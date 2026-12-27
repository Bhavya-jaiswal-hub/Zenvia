/**
 * ZENVIA Google Apps Script Web App
 * Paste the full contents of this file into your Google Sheet's Apps Script editor (Code.gs).
 * Store APPS_SCRIPT_SECRET (and optional OWNER_EMAIL) in Project Settings -> Script properties.
 * Never hardcode or commit secrets in this file.
 */

const ALLOWED_TABS = {
  'bulk-order': 'BulkOrders',
  'feedback': 'Feedback',
  'distributor': 'Distributors',
};

const BULK_ORDER_HEADERS = [
  'Timestamp',
  'ReferenceID',
  'SubmissionID',
  'Status',
  'Name',
  'Phone',
  'BusinessType',
  'Pack1L',
  'Pack500ml',
  'Pack200ml',
  'TotalPacks',
  'DateNeeded',
  'City',
  'DeliveryCheck',
  'Address',
  'Pincode',
  'Notes',
];

const FEEDBACK_HEADERS = [
  'Timestamp',
  'ReferenceID',
  'SubmissionID',
  'Status',
  'Rating',
  'FollowUpRequired',
  'Phone',
  'BatchCode',
  'Topic',
  'Details',
];

const FEEDBACK_TOPIC_LABELS = {
  general: 'General feedback',
  seal: 'Cap or seal issue',
  bottle: 'Bottle damage or leak',
  taste: 'Taste or clarity',
  retail: 'Pricing or store availability',
};

const DISTRIBUTOR_HEADERS = [
  'Timestamp',
  'ReferenceID',
  'SubmissionID',
  'Status',
  'FirmName',
  'Phone',
  'City',
  'MonthlyVolume',
];

const DISTRIBUTOR_VOLUME_LABELS = {
  '100-300': '100 – 300 packs / month',
  '300-1000': '300 – 1,000 packs / month',
  '1000+': '1,000+ packs / month',
};

const FORM_HEADERS = {
  'bulk-order': BULK_ORDER_HEADERS,
  'feedback': FEEDBACK_HEADERS,
  'distributor': DISTRIBUTOR_HEADERS,
};

function safeSheetText(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  const trimmedLeft = str.replace(/^[\s\u00A0]+/, '');
  if (/^[=+\-@\t\r]/.test(str) || /^[=+\-@]/.test(trimmedLeft)) {
    return "'" + str;
  }
  return str;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function ensureSheetWithHeaders(ss, tabName, headers) {
  let sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function findExistingSubmissionReference(sheet, submissionId) {
  if (!submissionId) return null;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;

  const lastCol = sheet.getLastColumn();
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const subColIdx = headers.indexOf('SubmissionID');
  const refColIdx = headers.indexOf('ReferenceID');
  if (subColIdx === -1 || refColIdx === -1) return null;

  const rows = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  for (let i = 0; i < rows.length; i += 1) {
    if (String(rows[i][subColIdx] || '').trim() === submissionId) {
      const existingRef = String(rows[i][refColIdx] || '').trim();
      return existingRef || null;
    }
  }
  return null;
}

function getOwnerNotificationEmail(props) {
  return (
    (props.getProperty('OWNER_EMAIL') || '').trim() ||
    Session.getEffectiveUser().getEmail()
  );
}

function sendBulkOrderEmail(props, referenceId, submittedAt, data) {
  try {
    const ownerEmail = getOwnerNotificationEmail(props);

    if (!ownerEmail) {
      console.warn('sendBulkOrderEmail skipped: OWNER_EMAIL not set and getEffectiveUser() returned empty.');
      return false;
    }

    const subject = '[ZENVIA Bulk Order] ' + referenceId + ' - ' + (data.city || 'Order');
    const bodyLines = [
      'New Bulk Order Enquiry Received',
      '--------------------------------',
      'Reference ID: ' + referenceId,
      'Status: New',
      'Submitted: ' + submittedAt,
      '',
      'Name / Business: ' + (data.name || ''),
      'Mobile: ' + (data.phone || ''),
      'Business Type: ' + (data.businessType || ''),
      '',
      'Packs Requested:',
      '  - 1 litre: ' + Number(data.pack1L || 0),
      '  - 500 ml: ' + Number(data.pack500ml || 0),
      '  - 200 ml: ' + Number(data.pack200ml || 0),
      '  - Total packs: ' + Number(data.totalPacks || 0),
      '',
      'Date Needed: ' + (data.dateNeeded || ''),
      'City: ' + (data.city || '') + ' (' + (data.deliveryCheck || '') + ')',
      'Area & Address: ' + (data.address || ''),
      'Pincode: ' + (data.pincode || ''),
      'Notes: ' + (data.notes || 'None'),
    ];
    MailApp.sendEmail(ownerEmail, subject, bodyLines.join('\n'));
    return true;
  } catch (mailErr) {
    // Sheet save already succeeded; do not fail order confirmation
    console.error('sendBulkOrderEmail failed:', mailErr && mailErr.message ? mailErr.message : mailErr);
    return false;
  }
}

function sendFeedbackEmail(props, referenceId, submittedAt, data) {
  try {
    const ownerEmail = getOwnerNotificationEmail(props);

    if (!ownerEmail) {
      console.warn('sendFeedbackEmail skipped: OWNER_EMAIL not set and getEffectiveUser() returned empty.');
      return false;
    }

    const rating = Number(data.rating || 0);
    const followUpRequired = Boolean(data.followUpRequired) || (rating >= 1 && rating <= 3);
    const topicKey = String(data.topic || 'general');
    const topicLabel = FEEDBACK_TOPIC_LABELS[topicKey] || topicKey;
    const tagPrefix = followUpRequired ? '[ZENVIA Complaint - ' : '[ZENVIA Feedback - ';
    const subject = tagPrefix + rating + '★] ' + referenceId + ' - ' + topicLabel;

    const bodyLines = [
      followUpRequired ? 'New Customer Complaint Received' : 'New Customer Feedback Received',
      '--------------------------------',
      'Reference ID: ' + referenceId,
      'Status: New',
      'Submitted: ' + submittedAt,
      '',
      'Rating: ' + rating + ' / 5',
      'Follow-up Required: ' + (followUpRequired ? 'Yes' : 'No'),
      'Topic: ' + topicLabel,
      'Mobile: ' + (followUpRequired && data.phone ? data.phone : 'N/A'),
      'Batch Code: ' + (followUpRequired && data.batchCode ? data.batchCode : 'N/A'),
      'Details: ' + (data.details || 'None'),
    ];
    MailApp.sendEmail(ownerEmail, subject, bodyLines.join('\n'));
    return true;
  } catch (mailErr) {
    // Sheet save already succeeded; do not fail feedback confirmation
    console.error('sendFeedbackEmail failed:', mailErr && mailErr.message ? mailErr.message : mailErr);
    return false;
  }
}

function sendDistributorEmail(props, referenceId, submittedAt, data) {
  try {
    const ownerEmail = getOwnerNotificationEmail(props);

    if (!ownerEmail) {
      console.warn('sendDistributorEmail skipped: OWNER_EMAIL not set and getEffectiveUser() returned empty.');
      return false;
    }

    const volumeKey = String(data.monthlyVolume || '');
    const volumeLabel = DISTRIBUTOR_VOLUME_LABELS[volumeKey] || volumeKey;
    const subject = '[ZENVIA Distributor Enquiry] ' + referenceId + ' - ' + (data.city || 'Territory');
    const bodyLines = [
      'New Distributor Enquiry Received',
      '--------------------------------',
      'Reference ID: ' + referenceId,
      'Status: New',
      'Submitted: ' + submittedAt,
      '',
      'Firm / Agency: ' + (data.firmName || ''),
      'Mobile: ' + (data.phone || ''),
      'City / District: ' + (data.city || ''),
      'Estimated Monthly Volume: ' + volumeLabel,
    ];
    MailApp.sendEmail(ownerEmail, subject, bodyLines.join('\n'));
    return true;
  } catch (mailErr) {
    // Sheet save already succeeded; do not fail distributor confirmation
    console.error('sendDistributorEmail failed:', mailErr && mailErr.message ? mailErr.message : mailErr);
    return false;
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let hasLock = false;

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, saved: false, error: 'Empty request body' });
    }

    const payload = JSON.parse(e.postData.contents);
    const props = PropertiesService.getScriptProperties();
    const expectedSecret = props.getProperty('APPS_SCRIPT_SECRET') || '';

    if (!expectedSecret || payload.secret !== expectedSecret) {
      return jsonResponse({ ok: false, saved: false, error: 'Unauthorized' });
    }

    const formType = String(payload.formType || '');
    const tabName = ALLOWED_TABS[formType];
    if (!tabName) {
      return jsonResponse({ ok: false, saved: false, error: 'Unsupported formType' });
    }

    const submissionId = String(payload.submissionId || '').trim();
    const candidateReferenceId = String(payload.referenceId || '').trim();
    const timestamp = safeSheetText(payload.submittedAt || new Date().toISOString());
    const data = payload.data || {};

    lock.waitLock(10000);
    hasLock = true;

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const headers = FORM_HEADERS[formType];
    const sheet = ensureSheetWithHeaders(ss, tabName, headers);
    const existingRef = findExistingSubmissionReference(sheet, submissionId);

    if (existingRef) {
      lock.releaseLock();
      hasLock = false;
      return jsonResponse({
        ok: true,
        saved: true,
        duplicate: true,
        referenceId: existingRef,
        emailSent: false,
      });
    }

    if (formType === 'bulk-order') {
      const row = [
        timestamp,
        safeSheetText(candidateReferenceId),
        safeSheetText(submissionId),
        'New',
        safeSheetText(data.name),
        safeSheetText(data.phone),
        safeSheetText(data.businessType),
        Number(data.pack1L || 0),
        Number(data.pack500ml || 0),
        Number(data.pack200ml || 0),
        Number(data.totalPacks || 0),
        safeSheetText(data.dateNeeded),
        safeSheetText(data.city),
        safeSheetText(data.deliveryCheck),
        safeSheetText(data.address),
        safeSheetText(data.pincode),
        safeSheetText(data.notes || ''),
      ];
      sheet.appendRow(row);
      SpreadsheetApp.flush();
    } else if (formType === 'feedback') {
      const ratingNum = Number(data.rating || 0);
      const followUp = Boolean(data.followUpRequired) || (ratingNum >= 1 && ratingNum <= 3);
      const row = [
        timestamp,
        safeSheetText(candidateReferenceId),
        safeSheetText(submissionId),
        'New',
        ratingNum,
        followUp ? 'Yes' : 'No',
        followUp ? safeSheetText(data.phone) : '',
        followUp ? safeSheetText(data.batchCode) : '',
        safeSheetText(data.topic),
        safeSheetText(data.details || ''),
      ];
      sheet.appendRow(row);
      SpreadsheetApp.flush();
    } else if (formType === 'distributor') {
      const row = [
        timestamp,
        safeSheetText(candidateReferenceId),
        safeSheetText(submissionId),
        'New',
        safeSheetText(data.firmName),
        safeSheetText(data.phone),
        safeSheetText(data.city),
        safeSheetText(data.monthlyVolume),
      ];
      sheet.appendRow(row);
      SpreadsheetApp.flush();
    }

    lock.releaseLock();
    hasLock = false;

    const emailSent =
      formType === 'bulk-order'
        ? sendBulkOrderEmail(props, candidateReferenceId, String(payload.submittedAt || ''), data)
        : formType === 'feedback'
          ? sendFeedbackEmail(props, candidateReferenceId, String(payload.submittedAt || ''), data)
          : formType === 'distributor'
            ? sendDistributorEmail(props, candidateReferenceId, String(payload.submittedAt || ''), data)
            : false;

    return jsonResponse({
      ok: true,
      saved: true,
      duplicate: false,
      referenceId: candidateReferenceId,
      emailSent: emailSent,
    });
  } catch (err) {
    if (hasLock) {
      try {
        lock.releaseLock();
      } catch (_) {}
    }
    return jsonResponse({
      ok: false,
      saved: false,
      error: err && err.message ? String(err.message) : 'Script error',
    });
  }
}
