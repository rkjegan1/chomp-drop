# Chomp Drop (Vercel Email Setup)

Players only share photos and approximate location if they explicitly opt in on the start screen. Clicking **Stop capturing** immediately ends the game, stops the camera, and shows the end screen.

## Files

- `index.html` — The game frontend (posts to `/api/submit` on the same Vercel deployment).
- `api/submit.js` — Vercel serverless function that emails consented photos, approximate location, and deletion requests using Nodemailer.
- `Code.gs` — Legacy Google Apps Script backend (no longer needed when using Vercel).

## Deploy to Vercel

1. Push this folder to a GitHub repository (or run `vercel` from this directory).
2. Import the project in Vercel. No build command or output directory override is required.
3. In Vercel **Project Settings → Environment Variables**, add:
   - `SMTP_HOST` — `smtp.gmail.com` (default if omitted)
   - `SMTP_PORT` — `465` (default if omitted)
   - `SMTP_USER` — Your sending email address (e.g., your Gmail address)
   - `SMTP_PASS` — Your SMTP password or Gmail **App Password** (not your normal Gmail login password)
   - `TO_EMAIL` — The email address where you want to receive photos and location (defaults to `SMTP_USER` if omitted)
4. Redeploy after adding environment variables.

## Notes on "Delete what I sent"

Unlike Google Drive files, delivered emails cannot be un-sent automatically. Clicking **Delete what I sent** emails you a delete request containing the player's session ID so you can remove those emails manually.
