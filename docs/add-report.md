# How to Add a Quality Report

Follow these steps whenever you have a new batch test PDF to publish on the ZENVIA website.

---

## Step 1: Save the PDF in `public/reports/`

1. Rename the PDF file using lowercase letters, numbers, and hyphens only (no spaces).
   - Example filename format: `YYYY-MM-DD-<batch>.pdf` (for example `2026-12-26-zv01.pdf`).
2. Copy the PDF file into the `public/reports/` folder.

---

## Step 2: Add the Report Entry to `src/data/reports.json`

1. Open [src/data/reports.json](../src/data/reports.json).
2. If the file is currently `[]`, replace it with `[ { ... } ]`. If it already has reports, add a comma `,` after the previous `}` and paste the new `{ ... }` object inside the outer `[ ... ]` list.
3. Fill in every field using the exact numbers and dates from your test report (do not leave any field blank):

```json
[
  {
    "batches": ["<BATCH_CODE_1>"],
    "manufacturingDate": "YYYY-MM-DD",
    "bestBefore": "<SHELF_LIFE_FROM_LABEL>",
    "testDate": "YYYY-MM-DD",
    "testType": "external lab",
    "labName": "<LAB_NAME>",
    "parameters": [
      {
        "name": "<PARAMETER_NAME>",
        "value": "<MEASURED_VALUE>",
        "unit": "<UNIT_OR_DASH>",
        "permittedLimit": "<PERMITTED_LIMIT>"
      }
    ],
    "pdfPath": "/reports/<YOUR_FILE>.pdf"
  }
]
```

### Field Reference

| Field | What to enter | Notes |
| :--- | :--- | :--- |
| `batches` | List of batch codes covered by this report | Example: `["ZV2601"]` or `["ZV2601", "ZV2602"]`. Search ignores upper/lowercase and extra spaces. |
| `manufacturingDate` | Date the batch was bottled | Must use `YYYY-MM-DD` format (e.g. `"2026-12-26"`). |
| `bestBefore` | Best-before text printed on the bottle | Copy directly from the bottle/report (e.g. `"6 months from manufacturing"`). |
| `testDate` | Date the lab tested the sample | Must use `YYYY-MM-DD` format. The newest `testDate` appears as the **Latest report** card. |
| `testType` | `"in-house"` or `"external lab"` | Must match one of these two exact values. |
| `labName` | Name of the testing lab or in-house facility | Copy directly from the certificate. |
| `parameters` | List of tested parameters | At least 1 item. Each needs `name`, `value`, `unit` (use `"-"` if there is no unit, such as pH), and `permittedLimit`. |
| `pdfPath` | Path to the PDF inside `public/reports/` | Always starts with `/reports/` and ends with `.pdf` (must match the exact filename from Step 1). |

---

## Step 3: Verify with `npm run build`

Run the build check before committing or deploying:

```bash
npm run build
```

- If a field is missing/empty or the PDF file is missing from `public/reports/`, the build stops immediately and prints which entry and field need fixing.
- When `npm run build` succeeds with zero errors, commit `public/reports/<file>.pdf` and `src/data/reports.json` and deploy.

---

## Updating FSSAI Licence, Purification Steps, or WhatsApp Contact

Edit [src/config/business.ts](../src/config/business.ts):
- `fssaiLicenceNumber`: enter your verified FSSAI licence number (leave `""` to keep hidden).
- `purificationSteps`: add `{ title, description }` items in order (leave `[]` to keep hidden). Avoid health claims or words like *mineral*, *natural*, *spring*, or *mountain*.
- `contact.whatsapp`: enter digits with country code (no `+` or spaces) so the batch-not-found **Contact** button opens WhatsApp directly; leave `""` to route customers to the `#feedback` form.
