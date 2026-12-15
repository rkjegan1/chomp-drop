import nodemailer from "nodemailer";

const SESSION_RE = /^[a-z0-9]{8,20}$/;
const MAX_PHOTO_BASE64_LENGTH = 500000;

function parseBody(body) {
  if (!body) return null;
  if (typeof body === "string") {
    return JSON.parse(body);
  }
  if (typeof body === "object") {
    return body;
  }
  return null;
}

function getTransporter() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    throw new Error("Missing SMTP_USER or SMTP_PASS environment variables");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  let data;
  try {
    data = parseBody(req.body);
  } catch {
    return res.status(400).json({ ok: false, error: "Invalid JSON" });
  }

  if (!data || !SESSION_RE.test(data.session || "")) {
    return res.status(400).json({ ok: false, error: "Bad session" });
  }

  const fromEmail = process.env.SMTP_USER;
  const toEmail = process.env.TO_EMAIL || fromEmail;

  try {
    const transporter = getTransporter();

    if (data.type === "photos") {
      const photos = Array.isArray(data.photos) ? data.photos : [];
      if (!photos.length || photos.length > 10) {
        return res.status(400).json({ ok: false, error: "Invalid photos payload" });
      }

      const attachments = [];
      for (const p of photos) {
        const n = Number(p?.n);
        const b64 = typeof p?.data === "string" ? p.data : "";
        if (!Number.isInteger(n) || n < 1 || n > 10 || !b64 || b64.length >= MAX_PHOTO_BASE64_LENGTH) {
          return res.status(400).json({ ok: false, error: "Invalid photo item" });
        }
        attachments.push({
          filename: `${data.session}_${n}.jpg`,
          content: Buffer.from(b64, "base64"),
          contentType: "image/jpeg",
        });
      }

      await transporter.sendMail({
        from: fromEmail,
        to: toEmail,
        subject: `Chomp Drop photos (${attachments.length}) - ${data.session}`,
        text: `Session: ${data.session}\n${attachments.length} photo(s) sent together with player consent.`,
        attachments,
      });

      return res.status(200).json({ ok: true, count: attachments.length });
    }

    if (data.type === "photo") {
      const n = Number(data.n);
      const b64 = typeof data.data === "string" ? data.data : "";
      if (!Number.isInteger(n) || n < 1 || n > 10 || !b64 || b64.length >= MAX_PHOTO_BASE64_LENGTH) {
        return res.status(400).json({ ok: false, error: "Invalid photo payload" });
      }

      const filename = `${data.session}_${n}.jpg`;
      await transporter.sendMail({
        from: fromEmail,
        to: toEmail,
        subject: `Chomp Drop photo ${n} (${data.session})`,
        text: `Session: ${data.session}\nPhoto #${n} sent with player consent.`,
        attachments: [
          {
            filename,
            content: Buffer.from(b64, "base64"),
            contentType: "image/jpeg",
          },
        ],
      });

      return res.status(200).json({ ok: true });
    }

    if (data.type === "location") {
      const lat = Number(data.lat);
      const lon = Number(data.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        return res.status(400).json({ ok: false, error: "Invalid location payload" });
      }

      await transporter.sendMail({
        from: fromEmail,
        to: toEmail,
        subject: `Chomp Drop location (${data.session})`,
        text: `Session: ${data.session}\nApproximate location (shared with player consent): ${lat}, ${lon}\nMap: https://maps.google.com/?q=${lat},${lon}`,
      });

      return res.status(200).json({ ok: true });
    }

    if (data.type === "delete") {
      await transporter.sendMail({
        from: fromEmail,
        to: toEmail,
        subject: `Chomp Drop DELETE REQUEST (${data.session})`,
        text: `A player clicked "Delete what I sent" for session: ${data.session}.\nPlease delete any emails and attachments matching this session ID.`,
      });

      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ ok: false, error: "Unknown request type" });
  } catch (err) {
    console.error("submit error:", err);
    return res.status(500).json({ ok: false, error: "Failed to send email" });
  }
}
