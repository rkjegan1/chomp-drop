// Google Apps Script: saves what players agree to send into your Drive folder
const FOLDER_ID = "PASTE_FOLDER_ID_HERE";

function doPost(e) {
  let ok = false;
  try {
    const d = JSON.parse(e.postData.contents);
    if (!/^[a-z0-9]{8,20}$/.test(d.session)) throw new Error("bad session");
    const folder = DriveApp.getFolderById(FOLDER_ID);
    if (d.type === "photo" && d.n >= 1 && d.n <= 10 && d.data.length < 500000) {
      folder.createFile(Utilities.newBlob(Utilities.base64Decode(d.data), "image/jpeg", d.session + "_" + Number(d.n) + ".jpg"));
      ok = true;
    } else if (d.type === "location") {
      folder.createFile(d.session + "_location.txt", Number(d.lat) + ", " + Number(d.lon));
      ok = true;
    } else if (d.type === "delete") {
      const files = folder.getFiles();
      while (files.hasNext()) {
        const f = files.next();
        if (f.getName().indexOf(d.session + "_") === 0) f.setTrashed(true);
      }
      ok = true;
    }
  } catch (err) { console.error(err); }
  return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON);
}
