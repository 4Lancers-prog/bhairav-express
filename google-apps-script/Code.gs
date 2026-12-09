/**
 * Bhairav Express – website enquiries -> Google Sheet
 *
 * Paste this whole file into the Google Sheet's Apps Script editor
 * (Extensions > Apps Script), then Deploy > New deployment > Web app:
 *   Execute as: Me      Who has access: Anyone
 * Copy the Web app URL into the website's .env as VITE_GOOGLE_SHEET_URL.
 * Full steps: GOOGLE_SHEETS_SETUP.md in the project root.
 *
 * Each form gets its own tab (created automatically with a header row):
 *   "Contact Enquiries"  <- Contact page form
 *   "Quote Requests"     <- Get a Quote form
 */

// Optional: an email address to notify on every new enquiry ('' = no email).
var NOTIFY_EMAIL = '';

var FORMS = {
  contact: {
    sheet: 'Contact Enquiries',
    columns: [
      ['fullName', 'Full Name'],
      ['phone', 'Phone'],
      ['email', 'Email'],
      ['pickupLocation', 'Pickup Location'],
      ['deliveryLocation', 'Delivery Location'],
      ['shipmentType', 'Shipment Type'],
      ['message', 'Message'],
    ],
  },
  quote: {
    sheet: 'Quote Requests',
    columns: [
      ['customerName', 'Customer Name'],
      ['mobile', 'Mobile'],
      ['email', 'Email'],
      ['pickupCity', 'Pickup City'],
      ['destinationCity', 'Destination City'],
      ['shipmentType', 'Shipment Type'],
      ['weight', 'Approx. Weight (kg)'],
      ['requirements', 'Requirements'],
    ],
  },
};

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(10000);
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    // Spam bots fill the hidden honeypot field: accept quietly, store nothing.
    if (data['bot-field']) return json_({ result: 'success' });

    var form = FORMS[data.formName];
    if (!form) return json_({ result: 'error', error: 'Unknown form' });

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(form.sheet) || ss.insertSheet(form.sheet);
    var headers = ['Received (IST)'].concat(form.columns.map(function (c) { return c[1]; }), ['Website Page', 'Status']);

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
      sheet.getRange(1, 1, 1, headers.length)
        .setFontWeight('bold').setBackground('#092B55').setFontColor('#ffffff');
      sheet.setFrozenRows(1);
    }

    var received = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd-MM-yyyy HH:mm:ss');
    var row = [received]
      .concat(form.columns.map(function (c) { return clean_(data[c[0]]); }))
      .concat([clean_(data.page), 'New']);
    sheet.appendRow(row);
    sheet.autoResizeColumns(1, headers.length);

    if (NOTIFY_EMAIL) {
      var lines = form.columns.map(function (c) { return c[1] + ': ' + (data[c[0]] || '-'); });
      MailApp.sendEmail(NOTIFY_EMAIL, 'New website ' + data.formName + ' enquiry – Bhairav Express', lines.join('\n'));
    }

    return json_({ result: 'success' });
  } catch (err) {
    return json_({ result: 'error', error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Opening the Web app URL in a browser shows this: handy to check the deployment works.
function doGet() {
  return json_({ result: 'ok', message: 'Bhairav Express enquiry endpoint is running.' });
}

function clean_(value) {
  var s = String(value == null ? '' : value).trim().slice(0, 3000);
  // stop text like "=..." or "+91..." being treated as a spreadsheet formula
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
