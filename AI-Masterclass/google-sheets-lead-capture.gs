/**
 * TheGrowthLoop – Lead capture to Google Sheets
 *
 * Setup (5 minutes):
 * 1. Create a Google Sheet named "TGL Leads".
 * 2. Extensions → Apps Script → paste this whole file → Save.
 * 3. Deploy → New deployment → type "Web app"
 *      Execute as: Me    |    Who has access: Anyone
 * 4. Copy the Web app URL and paste it into assets/js/config.js → leadWebhookUrl.
 * 5. Submit a test lead from a landing page and check the "Leads" tab.
 */
const SHEET_NAME = "Leads";
const HEADERS = ["Timestamp", "Name", "Phone", "Email", "Profile", "Course", "Price", "Page",
  "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "Payment status"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const sheet = getSheet_();
    const clean = (v, max) => String(v == null ? "" : v).replace(/^[=+\-@]/, "'$&").slice(0, max || 200); // blocks formula injection

    sheet.appendRow([
      new Date(),
      clean(data.name, 80), clean(data.phone, 20), clean(data.email, 120), clean(data.profile, 40),
      clean(data.course, 80), clean(data.price, 10), clean(data.page, 120),
      clean(data.utm_source), clean(data.utm_medium), clean(data.utm_campaign),
      clean(data.utm_content), clean(data.utm_term), clean(data.fbclid),
      "Pending" // change to "Paid" after you verify the Razorpay payment
    ]);
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
  }
  return sheet;
}
