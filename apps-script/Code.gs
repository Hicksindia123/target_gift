/**
 * ============================================================================
 * Party Gift Eligibility Dashboard — Google Apps Script Backend (Code.gs)
 * ============================================================================
 *
 * DEPLOYMENT SETTINGS:
 *   Deploy as Web App:
 *   - Execute as: Me
 *   - Who has access: Anyone
 *
 * SCRIPT PROPERTY (for doPost writes):
 *   Project Settings -> Script Properties -> DISPATCH_SHARED_SECRET
 *   (must match `config.PHASE_2_SHARED_SECRET` in `src/config.ts`)
 * ============================================================================
 */

var SPREADSHEET_ID = '1FCG_fg11Ssmh4quVx7LKWlcaffALDhqNR-jd8IQz4Ok';
var DEFAULT_TAB_NAME = 'Data';
var DISPATCH_TAB_NAME = 'Dispatches';

// Columns added to the existing "Data" tab (after Col W) to mirror dispatch/delivery state
var DATA_DISPATCH_START_COL = 24; // Column X
var DATA_DISPATCH_HEADERS = [
  'Gift Sent',
  'Delivered',
  'Dispatch Status',
  'Docket / Challan',
  'Dispatch Date',
  'Dispatch Marked By'
];

var DISPATCH_SHEET_HEADERS = [
  'Party ID',
  'Row Number',
  'Party Name',
  'Gift Sent',
  'Delivered',
  'Dispatch Status',
  'Docket No',
  'Challan No',
  'Dispatch Date',
  'Courier',
  'Notes',
  'Marked By',
  'Role',
  'Timestamp'
];

function colIndexToLetter_(index) {
  var letter = '';
  var n = index;
  while (n > 0) {
    var rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

function isSkippableRow_(rowValues) {
  var colB = rowValues[1]; // Column B = Party Name
  if (colB === null || colB === undefined || String(colB).trim() === '') {
    return true;
  }
  var bLower = String(colB).trim().toLowerCase();
  return (
    bLower === 'party' ||
    bLower === 'party name' ||
    bLower === 'dealer' ||
    bLower === 'dealer name'
  );
}

function openTargetSpreadsheet_(sheetIdParam) {
  var sheetId = sheetIdParam || SPREADSHEET_ID;
  if (sheetId && sheetId.indexOf('REPLACE_WITH') === -1) {
    return SpreadsheetApp.openById(sheetId);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function ensureDispatchesSheet_(ss) {
  var sheet = ss.getSheetByName(DISPATCH_TAB_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(DISPATCH_TAB_NAME);
    sheet.appendRow(DISPATCH_SHEET_HEADERS);
    sheet.getRange(1, 1, 1, DISPATCH_SHEET_HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureDataDispatchHeaders_(dataSheet) {
  var current = dataSheet
    .getRange(1, DATA_DISPATCH_START_COL, 1, DATA_DISPATCH_HEADERS.length)
    .getValues()[0];
  var needsUpdate = false;
  for (var i = 0; i < DATA_DISPATCH_HEADERS.length; i++) {
    if (String(current[i] || '').trim() === '') {
      needsUpdate = true;
      break;
    }
  }
  if (needsUpdate) {
    dataSheet
      .getRange(1, DATA_DISPATCH_START_COL, 1, DATA_DISPATCH_HEADERS.length)
      .setValues([DATA_DISPATCH_HEADERS])
      .setFontWeight('bold');
  }
}

function findDataRowIndex_(dataSheet, rowNumber, partyName) {
  var lastRow = dataSheet.getLastRow();
  if (lastRow < 2) return -1;

  if (rowNumber && rowNumber >= 2 && rowNumber <= lastRow) {
    var colBVal = String(dataSheet.getRange(rowNumber, 2).getValue() || '').trim();
    if (!partyName || colBVal.toLowerCase() === String(partyName).trim().toLowerCase()) {
      return rowNumber;
    }
  }

  if (partyName) {
    var target = String(partyName).trim().toLowerCase();
    var colBValues = dataSheet.getRange(2, 2, lastRow - 1, 1).getValues();
    for (var i = 0; i < colBValues.length; i++) {
      if (String(colBValues[i][0] || '').trim().toLowerCase() === target) {
        return i + 2;
      }
    }
  }
  return -1;
}

function readDispatchesMap_(ss) {
  var dispatchSheet = ss.getSheetByName(DISPATCH_TAB_NAME);
  var map = {};
  if (!dispatchSheet || dispatchSheet.getLastRow() < 2) {
    return map;
  }

  var values = dispatchSheet.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    var r = values[i];
    var partyId = String(r[0] || '').trim();
    if (!partyId) continue;

    var giftSentStr = String(r[3] || '').trim().toLowerCase();
    var deliveredStr = String(r[4] || '').trim().toLowerCase();
    var status = String(r[5] || 'pending').trim().toLowerCase();
    var delivered = deliveredStr === 'yes' || deliveredStr === 'true' || status === 'delivered';
    var giftSent =
      giftSentStr === 'yes' ||
      giftSentStr === 'true' ||
      status === 'dispatched' ||
      delivered;

    map[partyId] = {
      partyId: partyId,
      rowNumber: r[1] ? Number(r[1]) : undefined,
      partyName: String(r[2] || ''),
      giftSent: giftSent,
      delivered: delivered,
      status: delivered ? 'delivered' : giftSent ? 'dispatched' : 'pending',
      docketNo: String(r[6] || ''),
      challanNo: String(r[7] || ''),
      dispatchDate: String(r[8] || ''),
      courier: String(r[9] || ''),
      notes: String(r[10] || ''),
      markedBy: String(r[11] || ''),
      role: String(r[12] || 'ADMIN'),
      timestamp: String(r[13] || '')
    };
  }
  return map;
}

/**
 * Optional one-time helper you can run from the Apps Script Editor
 * to pre-create the "Dispatches" tab and columns X..AC on "Data".
 */
function setupDispatchTracking() {
  var ss = openTargetSpreadsheet_(null);
  if (!ss) throw new Error('Spreadsheet not found. Set SPREADSHEET_ID first.');
  ensureDispatchesSheet_(ss);
  var dataSheet = ss.getSheetByName(DEFAULT_TAB_NAME);
  if (dataSheet) {
    ensureDataDispatchHeaders_(dataSheet);
  }
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('DISPATCH_SHARED_SECRET')) {
    props.setProperty('DISPATCH_SHARED_SECRET', 'pged_2026_k9X4mQ8vR2nL7wP5');
  }
}

function extractPeriodLabel_(sheetTitle) {
  if (!sheetTitle) return '';
  var cleaned = String(sheetTitle).trim();
  // Match month ranges like "OCT-DEC 2026" or "Jan - Mar 2027"
  var rangeMatch = cleaned.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s*[-–—to]+\s*(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s*,?\s*(\d{4})\b/i
  );
  if (rangeMatch) {
    var cap = function (s) {
      var short = s.slice(0, 3).toLowerCase();
      return short.charAt(0).toUpperCase() + short.slice(1);
    };
    return cap(rangeMatch[1]) + '–' + cap(rangeMatch[2]) + ' ' + rangeMatch[3];
  }
  return cleaned.replace(/^target\s+/i, '').trim() || cleaned;
}

/**
 * GET endpoint — Reads the "Data" tab (or ?tab=...) from SPREADSHEET_ID (or ?sheetId=...)
 * and returns JSON rows plus saved dispatch/delivery statuses from "Dispatches".
 * Pass ?meta=1 for a fast lightweight response containing only spreadsheetName & periodLabel.
 */
function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var tabName = params.tab || DEFAULT_TAB_NAME;

    var ss = openTargetSpreadsheet_(params.sheetId);
    if (!ss) {
      return jsonResponse_({ error: 'Spreadsheet not found. Check SPREADSHEET_ID or ?sheetId=.' });
    }

    var spreadsheetName = ss.getName();
    var periodLabel = extractPeriodLabel_(spreadsheetName);

    if (params.meta === '1' || params.meta === 'true') {
      return jsonResponse_({
        spreadsheetId: ss.getId(),
        spreadsheetName: spreadsheetName,
        periodLabel: periodLabel,
        tabName: tabName,
        fetchedAt: new Date().toISOString()
      });
    }

    var sheet = ss.getSheetByName(tabName);
    if (!sheet) {
      return jsonResponse_({ error: 'Worksheet tab "' + tabName + '" not found.' });
    }

    var values = sheet.getDataRange().getValues();
    var rows = [];

    for (var r = 0; r < values.length; r++) {
      var row = values[r];
      if (isSkippableRow_(row)) {
        continue;
      }

      var obj = { _row: r + 1 };
      for (var c = 0; c < row.length; c++) {
        var cell = row[c];
        if (cell !== '' && cell !== null && cell !== undefined) {
          obj[colIndexToLetter_(c + 1)] = cell;
        }
      }
      rows.push(obj);
    }

    var dispatches = readDispatchesMap_(ss);

    return jsonResponse_({
      spreadsheetId: ss.getId(),
      spreadsheetName: spreadsheetName,
      periodLabel: periodLabel,
      tabName: tabName,
      fetchedAt: new Date().toISOString(),
      rowCount: rows.length,
      rows: rows,
      dispatches: dispatches
    });
  } catch (err) {
    return jsonResponse_({
      error: err && err.message ? err.message : String(err)
    });
  }
}

/**
 * POST endpoint — Records gift dispatch & delivery responses ("Gift Sent" & "Delivered")
 * into both the "Dispatches" sheet and columns X..AC of the "Data" sheet.
 * Requires matching Script Property `DISPATCH_SHARED_SECRET`.
 */
function doPost(e) {
  try {
    var rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var payload = JSON.parse(rawBody);

    var expectedSecret = PropertiesService.getScriptProperties().getProperty('DISPATCH_SHARED_SECRET');
    if (!expectedSecret) {
      return jsonResponse_({
        ok: false,
        error:
          'Server setup incomplete: add DISPATCH_SHARED_SECRET in Apps Script Project Settings -> Script Properties.'
      });
    }
    if (payload.token !== expectedSecret) {
      return jsonResponse_({ ok: false, error: 'Unauthorized: invalid dispatch token.' });
    }

    if (!payload.partyId) {
      return jsonResponse_({ ok: false, error: 'Missing required field: partyId.' });
    }

    var ss = openTargetSpreadsheet_(payload.sheetId);
    if (!ss) {
      return jsonResponse_({ ok: false, error: 'Spreadsheet not found.' });
    }

    var dispatchSheet = ensureDispatchesSheet_(ss);
    var dataTabName = payload.tabName || DEFAULT_TAB_NAME;
    var dataSheet = ss.getSheetByName(dataTabName);

    var existingData = dispatchSheet.getDataRange().getValues();
    var targetRow = -1;
    for (var i = 1; i < existingData.length; i++) {
      if (String(existingData[i][0]) === String(payload.partyId)) {
        targetRow = i + 1;
        break;
      }
    }

    if (payload.action === 'delete') {
      if (targetRow > 0) {
        dispatchSheet.deleteRow(targetRow);
      }
      if (dataSheet) {
        var delDataRow = findDataRowIndex_(dataSheet, payload.rowNumber, payload.partyName);
        if (delDataRow > 0) {
          dataSheet
            .getRange(delDataRow, DATA_DISPATCH_START_COL, 1, DATA_DISPATCH_HEADERS.length)
            .clearContent();
        }
      }
      return jsonResponse_({
        ok: true,
        action: 'deleted',
        partyId: payload.partyId,
        message: 'Dispatch record deleted from Dispatches and Data sheets.'
      });
    }

    var delivered = Boolean(payload.delivered) || payload.status === 'delivered';
    var giftSent = Boolean(payload.giftSent) || payload.status === 'dispatched' || delivered;
    var status = delivered ? 'delivered' : giftSent ? 'dispatched' : 'pending';

    var rowValues = [
      String(payload.partyId),
      payload.rowNumber ? Number(payload.rowNumber) : '',
      String(payload.partyName || ''),
      giftSent ? 'Yes' : 'No',
      delivered ? 'Yes' : 'No',
      status,
      String(payload.docketNo || ''),
      String(payload.challanNo || ''),
      String(payload.dispatchDate || ''),
      String(payload.courier || ''),
      String(payload.notes || ''),
      String(payload.markedBy || ''),
      String(payload.role || ''),
      String(payload.timestamp || new Date().toISOString())
    ];

    var actionResult;
    if (targetRow > 0) {
      dispatchSheet.getRange(targetRow, 1, 1, rowValues.length).setValues([rowValues]);
      actionResult = 'updated';
    } else {
      dispatchSheet.appendRow(rowValues);
      actionResult = 'created';
    }

    // Mirror summary columns X..AC on the "Data" sheet
    if (dataSheet) {
      ensureDataDispatchHeaders_(dataSheet);
      var dataRowIdx = findDataRowIndex_(dataSheet, payload.rowNumber, payload.partyName);
      if (dataRowIdx > 0) {
        var docketChallan = [payload.docketNo, payload.challanNo].filter(Boolean).join(' / ');
        dataSheet
          .getRange(dataRowIdx, DATA_DISPATCH_START_COL, 1, DATA_DISPATCH_HEADERS.length)
          .setValues([
            [
              giftSent ? 'Yes' : 'No',
              delivered ? 'Yes' : 'No',
              status,
              docketChallan,
              String(payload.dispatchDate || ''),
              String(payload.markedBy || '')
            ]
          ]);
      }
    }

    return jsonResponse_({
      ok: true,
      action: actionResult,
      partyId: payload.partyId,
      message: 'Saved to Dispatches tab and synced to Data columns X–AC.'
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  }
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
