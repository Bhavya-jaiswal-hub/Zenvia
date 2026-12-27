# How to Set Up Google Sheet, Apps Script & Vercel Environment Variables

This guide walks you through connecting the ZENVIA website forms (**Bulk order**, **Feedback & complaints**, and **Distributor enquiry**) to a Google Sheet, automatic email alerts, and Vercel — no prior backend experience needed.

---

## Part 1: Create the Google Sheet (`BulkOrders`, `Feedback` & `Distributors` Tabs)

1. Open [Google Sheets](https://sheets.google.com) and sign in with the Google account where you want to store submissions and receive email alerts.
2. Click **Blank spreadsheet**.
3. At the top left, rename the file from *Untitled spreadsheet* to **ZENVIA Website Submissions**.
4. At the bottom left, double-click the tab name **Sheet1** and rename it exactly to:
   ```text
   BulkOrders
   ```
   *(Spelling and capital letters must match `BulkOrders`.)*
5. You do **not** need to create headers or the **`Feedback`** / **`Distributors`** tabs manually — the Apps Script automatically creates the 17 header columns on `BulkOrders` (`Timestamp`, `ReferenceID`, `SubmissionID`, `Status`, `Name`, `Phone`, `BusinessType`, `Pack1L`, `Pack500ml`, `Pack200ml`, `TotalPacks`, `DateNeeded`, `City`, `DeliveryCheck`, `Address`, `Pincode`, `Notes`), automatically creates the **`Feedback`** tab with its 10 frozen bold header columns (`Timestamp`, `ReferenceID`, `SubmissionID`, `Status`, `Rating`, `FollowUpRequired`, `Phone`, `BatchCode`, `Topic`, `Details`) on the first feedback submission, and automatically creates the **`Distributors`** tab with its 8 frozen bold header columns (`Timestamp`, `ReferenceID`, `SubmissionID`, `Status`, `FirmName`, `Phone`, `City`, `MonthlyVolume`) on the first distributor enquiry.

---

## Part 2: Paste the Google Apps Script (`Code.gs`)

The ready-to-use script lives in this repository at [scripts/apps-script/Code.gs](../scripts/apps-script/Code.gs).

1. Inside your **ZENVIA Website Submissions** Google Sheet, click **Extensions** → **Apps Script** in the top menu.
2. A new browser tab opens showing a file named `Code.gs`.
3. Open [scripts/apps-script/Code.gs](../scripts/apps-script/Code.gs) from this repository and copy its **entire contents**.
4. Back in the Apps Script browser tab, select everything currently inside `Code.gs`, delete it, and paste the copied code.
5. Click the **Save** icon (or press `Ctrl + S`) and name the project **ZENVIA Form Handler**.

> **What this script does:**
> - Checks your secret password (`APPS_SCRIPT_SECRET`) before accepting any request.
> - Uses `LockService` and the `SubmissionID` column so if a customer retries on a slow connection, it returns the original `ReferenceID` without creating a duplicate row or sending a second email.
> - Protects against spreadsheet formula injection (`=`, `+`, `-`, `@`), saves new orders with `Status = New`, and emails you via `MailApp.sendEmail`.

---

## Part 3: Add Script Properties (Secret Password & Email)

1. Generate a strong random secret password (at least 24 random letters/numbers with no spaces — for example `zenvia_9f4k2m8p7x1q6w3r5t8y`). Keep a temporary copy to paste into Vercel in Part 5, and **never commit this secret to git**.
2. In the Apps Script editor, click **Project Settings** (the gear icon on the left sidebar).
3. Scroll down to **Script Properties** and click **Add script property**:
   - **Property:** `APPS_SCRIPT_SECRET`
   - **Value:** *(paste the random secret you generated)*
4. *(Optional)* Click **Add script property** again if you want order notifications sent to a different email than the Google account that owns the Sheet:
   - **Property:** `OWNER_EMAIL`
   - **Value:** *(your preferred notification email address)*
5. Click **Save script properties**.

---

## Part 4: Deploy the Apps Script as a Web App

1. At the top right of the Apps Script editor, click **Deploy** → **New deployment**.
2. Next to **Select type**, click the gear icon and select **Web app**.
3. Fill in the settings carefully:
   - **Description:** `ZENVIA Form Handler v1`
   - **Execute as:** **Me** *(your Google account)*
   - **Who has access:** **Anyone** *(required so Vercel's server can call it; requests are still protected by `APPS_SCRIPT_SECRET`)*
4. Click **Deploy**.
5. Google will ask you to **Authorize access**:
   - Click **Authorize access** → choose your Google account.
   - If you see *"Google hasn't verified this app"*, click **Advanced** → **Go to ZENVIA Form Handler (unsafe)** → **Allow**.
6. Copy the **Web app URL** shown on the confirmation screen (it starts with `https://script.google.com/macros/s/.../exec`).

> **Important when updating `Code.gs` (e.g., enabling the `Feedback` tab in Step 4 or `Distributors` tab in Step 5):** Saving `Code.gs` alone does **not** update the live Web App. After pasting the updated code from [scripts/apps-script/Code.gs](../scripts/apps-script/Code.gs) and saving (`Ctrl + S`), click **Deploy** → **Manage deployments** → click the pencil (**Edit**) icon → change **Version** to **New version** → click **Deploy**. Your existing Web App URL (`APPS_SCRIPT_URL`), `APPS_SCRIPT_SECRET`, and `OWNER_EMAIL` remain unchanged, so no Vercel environment variable edits are needed.

---

## Part 5: Add Environment Variables in Vercel (Preview & Production)

1. Open your [Vercel Dashboard](https://vercel.com/dashboard) and select your **ZENVIA** project.
2. Go to **Settings** → **Environment Variables**.
3. Add the first variable:
   - **Key:** `APPS_SCRIPT_URL`
   - **Value:** *(paste the Web app URL ending in `/exec` from Part 4)*
   - **Environments:** Check **both `Production` and `Preview`** (and optionally `Development` if using `vercel dev`).
   - Click **Save**.
4. Add the second variable:
   - **Key:** `APPS_SCRIPT_SECRET`
   - **Value:** *(paste the exact same secret you set in Apps Script Part 3)*
   - **Environments:** Check **both `Production` and `Preview`** (and optionally `Development`).
   - Click **Save**.
5. **Redeploy so the new variables take effect:**
   - Go to **Deployments**, click the `...` menu on your latest deployment (or push a commit), and choose **Redeploy** so `/api/submit` receives the new environment variables.

> **Security reminder:** Never put `APPS_SCRIPT_URL`, `APPS_SCRIPT_SECRET`, or `OWNER_EMAIL` in `scripts/apps-script/Code.gs`, `src/config/business.ts`, or any file inside `src/` or `public/`. They belong **only** in Vercel Environment Variables and Apps Script Properties.

---

## Part 6: Quick Verification & Troubleshooting

1. Open your Vercel Preview or Production site:
   - Scroll to **Bulk order** and submit a test enquiry → verify **Bulk order enquiry received** (`ORD-...`), a new row in **`BulkOrders`** with `Status = New`, and an email notification.
   - Scroll to **Feedback & complaints** and test both a positive (`4–5` stars) and complaint (`1–3` stars) submission → verify **Feedback recorded** (`FB-...`), new rows in the auto-created **`Feedback`** tab with `Status = New`, and `[ZENVIA Feedback - ...★]` / `[ZENVIA Complaint - ...★]` email alerts.
   - Scroll to **Distributor enquiry** and submit a test enquiry → verify **Enquiry submitted** (`DST-...`), a new row in the auto-created **`Distributors`** tab with `Status = New`, and a `[ZENVIA Distributor Enquiry] DST-...` email alert.
2. Delete your test rows from `BulkOrders`, `Feedback`, and `Distributors` when finished testing.

### Common Issues

| Symptom | Likely Cause | Fix |
| :--- | :--- | :--- |
| Order fails with a server/gateway error and no row appears in Sheet | **Who has access** was left as *Only myself* instead of **Anyone**, or `APPS_SCRIPT_URL` doesn't end in `/exec` | In Apps Script, deploy as **Web app** with **Execute as: Me** and **Who has access: Anyone**; verify `APPS_SCRIPT_URL` in Vercel ends with `/exec`. |
| Order fails with `Unauthorized` | `APPS_SCRIPT_SECRET` in Vercel doesn't match `APPS_SCRIPT_SECRET` in Apps Script Properties | Re-copy the exact secret into both places (no extra spaces) and redeploy in Vercel. |
| Changes pasted into `Code.gs` don't take effect | Saved editor without creating a new deployment version | Click **Deploy** → **Manage deployments** → **Edit** → **Version: New version** → **Deploy**. |
| Env vars added in Vercel but site still says unavailable | Vercel does not inject new env vars into already-built deployments | Trigger a **Redeploy** in Vercel after saving environment variables. |
| Emails not arriving | Check Spam/Promotions folder, or Apps Script daily `MailApp` quota | Set `OWNER_EMAIL` in Script Properties or check `Sent` folder of the Google account executing the script. |
