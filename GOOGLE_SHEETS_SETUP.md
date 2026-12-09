# Save website enquiries to Google Sheets

Every enquiry sent from the **Contact** page and the **Get a Quote** page is saved as a new row in a Google Sheet.
Each form gets its own tab: **Contact Enquiries** and **Quote Requests**. The tabs and header rows are created automatically.

Setup takes about 5 minutes and is done once.

## 1. Create the sheet

1. Open [sheets.google.com](https://sheets.google.com) with the Google account that should own the enquiries.
2. Create a blank spreadsheet and name it, for example, **Bhairav Express – Website Enquiries**.

## 2. Add the script

1. In the sheet, open **Extensions → Apps Script**.
2. Delete everything in `Code.gs`, then paste the whole content of `google-apps-script/Code.gs` from this project.
3. Optional: to get an email for each new enquiry, set `NOTIFY_EMAIL` near the top, for example `var NOTIFY_EMAIL = 'you@example.com';`.
4. Click **Save** (disk icon).

## 3. Deploy it as a web app

1. Click **Deploy → New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Set:
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Click **Deploy**. Google asks you to authorise: choose your account, then **Advanced → Go to (project name) → Allow**.
   This permission lets the script write to *your* sheet. Visitors never get access to the sheet.
5. Copy the **Web app URL**. It looks like `https://script.google.com/macros/s/AKfy…/exec`.

Check it: open that URL in your browser. You should see
`{"result":"ok","message":"Bhairav Express enquiry endpoint is running."}`.

## 4. Connect the website

1. In the project root, create a file named `.env` (or edit it if it exists) and add:

   ```
   VITE_GOOGLE_SHEET_URL=https://script.google.com/macros/s/AKfy…/exec
   ```

2. Restart the dev server (`npm run dev`), or rebuild (`npm run build`).
3. **Cloudflare Pages / Netlify:** add the same variable in the site's settings
   (Cloudflare: *Settings → Environment variables*; Netlify: *Site configuration → Environment variables*), then redeploy.

## 5. Test

Send a test enquiry from the Contact page. Within a few seconds a new row appears in the **Contact Enquiries** tab.
The website only shows "Thank you" after the sheet has confirmed it saved the enquiry. If saving fails,
the visitor sees an error with the option to send the same details on WhatsApp instead, so no enquiry is lost.

## What is saved

| Tab | Columns |
|---|---|
| Contact Enquiries | Received (IST), Full Name, Phone, Email, Pickup Location, Delivery Location, Shipment Type, Message, Website Page, Status |
| Quote Requests | Received (IST), Customer Name, Mobile, Email, Pickup City, Destination City, Shipment Type, Approx. Weight (kg), Requirements, Website Page, Status |

**Status** starts as `New`. Your team can change it (for example to `Called` or `Done`) to track follow-ups.

## Changing the script later

After editing `Code.gs`, use **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**.
This keeps the same URL, so the website does not need changing.

## Notes

- Spam bots that fill the hidden honeypot field are ignored and never reach the sheet.
- Values starting with `=`, `+`, `-` or `@` are stored as plain text, so phone numbers like `+91…` show correctly and no one can inject spreadsheet formulas.
- Google Apps Script has daily quotas that are far above what a business website's enquiry form needs.
