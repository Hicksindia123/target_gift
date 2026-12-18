import xlsxBundle from 'virtual:xlsx-data';
import { config } from '../config';
import type { DataSourceMeta, DataSourceType, DispatchRecord, PartyInputRow } from '../types';
import { mapRawRowsToParties } from './rowMapper';

export interface DataFetchResponse {
  parties: PartyInputRow[];
  dispatches: Record<string, DispatchRecord>;
  meta: DataSourceMeta;
}

export interface DataAdapter {
  source: DataSourceType;
  load: () => Promise<DataFetchResponse>;
}

function extractPayload(payload: unknown): {
  rows: Array<Record<string, unknown>>;
  dispatches: Record<string, DispatchRecord>;
  tabName?: string;
  fetchedAt?: string;
} {
  if (Array.isArray(payload)) {
    return { rows: payload as Array<Record<string, unknown>>, dispatches: {} };
  }
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    const dispatches =
      obj.dispatches && typeof obj.dispatches === 'object'
        ? (obj.dispatches as Record<string, DispatchRecord>)
        : {};
    if (Array.isArray(obj.rows)) {
      return {
        rows: obj.rows as Array<Record<string, unknown>>,
        dispatches,
        tabName: typeof obj.tabName === 'string' ? obj.tabName : undefined,
        fetchedAt:
          typeof obj.fetchedAt === 'string'
            ? obj.fetchedAt
            : typeof obj.generatedAt === 'string'
              ? obj.generatedAt
              : undefined,
      };
    }
    if (Array.isArray(obj.data)) {
      return { rows: obj.data as Array<Record<string, unknown>>, dispatches };
    }
    if (typeof obj.error === 'string') {
      throw new Error(obj.error);
    }
  }
  throw new Error('Unexpected JSON shape returned from data source.');
}

/**
 * Adapter A: Fetches live JSON from the deployed Google Apps Script Web App URL.
 * Automatically falls back to /public/data/sample.json when APPS_SCRIPT_URL is empty
 * so local development works with zero setup.
 */
export const appsScriptAdapter: DataAdapter = {
  source: 'appsScript',
  async load(): Promise<DataFetchResponse> {
    const configuredUrl = config.APPS_SCRIPT_URL.trim();
    const hasRealSheetId =
      Boolean(config.SPREADSHEET_ID) && !config.SPREADSHEET_ID.includes('REPLACE_WITH');
    const isSampleFallback = configuredUrl.length === 0 || !hasRealSheetId;

    let requestUrl: string;
    if (isSampleFallback) {
      requestUrl = `${import.meta.env.BASE_URL}data/sample.json`;
    } else {
      const url = new URL(configuredUrl);
      url.searchParams.set('sheetId', config.SPREADSHEET_ID);
      if (config.TAB_NAME) {
        url.searchParams.set('tab', config.TAB_NAME);
      }
      requestUrl = url.toString();
    }

    const res = await fetch(requestUrl, {
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      throw new Error(
        `Failed to load party data (${res.status} ${res.statusText}) from ${
          isSampleFallback ? 'sample.json' : 'Apps Script'
        }.`
      );
    }

    const json: unknown = await res.json();
    const { rows, dispatches, tabName, fetchedAt } = extractPayload(json);
    const { parties, skippedRows } = mapRawRowsToParties(rows, config.COLUMN_MAP);

    return {
      parties,
      dispatches,
      meta: {
        source: 'appsScript',
        isSampleFallback,
        tabName: tabName ?? config.TAB_NAME,
        fetchedAt: fetchedAt ?? new Date().toISOString(),
        rowCount: parties.length,
        skippedRows,
      },
    };
  },
};

/**
 * Adapter B: Reads JSON pre-extracted from /public/data/export.xlsx at build time
 * using SheetJS (via `virtual:xlsx-data`).
 */
export const xlsxAdapter: DataAdapter = {
  source: 'xlsx',
  async load(): Promise<DataFetchResponse> {
    if (xlsxBundle.missingFile) {
      throw new Error(
        'Bundled Excel file not found at /public/data/export.xlsx. Place export.xlsx there and rebuild.'
      );
    }

    const { parties, skippedRows } = mapRawRowsToParties(
      xlsxBundle.rows,
      config.COLUMN_MAP
    );

    return {
      parties,
      dispatches: {},
      meta: {
        source: 'xlsx',
        isSampleFallback: false,
        tabName: xlsxBundle.tabName || config.TAB_NAME,
        fetchedAt: xlsxBundle.generatedAt || new Date().toISOString(),
        rowCount: parties.length,
        skippedRows,
      },
    };
  },
};

export function getDataAdapter(sourceOverride?: DataSourceType): DataAdapter {
  const activeSource = sourceOverride ?? config.DATA_SOURCE;
  return activeSource === 'xlsx' ? xlsxAdapter : appsScriptAdapter;
}

/**
 * Sends a dispatch/delivery record to Apps Script doPost authenticated with the shared secret.
 * Updates both the "Dispatches" sheet and tracking columns (X..AC) on the "Data" sheet.
 * When APPS_SCRIPT_URL is empty (local sample dev), persists cleanly in browser state so the UI is testable.
 */
export async function submitPhase2Dispatch(
  record: DispatchRecord
): Promise<{ ok: boolean; message: string; localOnly?: boolean }> {
  if (!config.ENABLE_PHASE_2_DISPATCH) {
    return {
      ok: false,
      message: 'Dispatch writes are currently disabled in src/config.ts.',
    };
  }

  const endpoint = config.APPS_SCRIPT_URL.trim();
  const hasRealSheetId =
    Boolean(config.SPREADSHEET_ID) && !config.SPREADSHEET_ID.includes('REPLACE_WITH');
  if (!endpoint || !hasRealSheetId) {
    return {
      ok: true,
      localOnly: true,
      message:
        'Saved in local session preview (set SPREADSHEET_ID in src/config.ts to write to Google Sheets).',
    };
  }

  const sheetId = config.SPREADSHEET_ID;

  const response = await fetch(endpoint, {
    method: 'POST',
    // text/plain avoids CORS preflight on Google Apps Script Web Apps
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'upsert',
      token: config.PHASE_2_SHARED_SECRET,
      sheetId,
      tabName: config.TAB_NAME,
      ...record,
    }),
  });

  if (!response.ok) {
    throw new Error(`Dispatch POST failed (${response.status} ${response.statusText}).`);
  }

  const data = (await response.json()) as { ok?: boolean; error?: string; message?: string };
  if (data.ok === false || data.error) {
    throw new Error(data.error || data.message || 'Apps Script rejected dispatch write.');
  }

  return { ok: true, message: data.message || 'Saved to Dispatches & Data sheets.' };
}

/**
 * Deletes a dispatch record via Apps Script doPost (SUPER_ADMIN only).
 */
export async function deletePhase2Dispatch(
  partyId: string,
  rowNumber?: number,
  partyName?: string
): Promise<{ ok: boolean; message: string }> {
  if (!config.ENABLE_PHASE_2_DISPATCH) {
    return { ok: false, message: 'Dispatch writes are disabled.' };
  }

  const endpoint = config.APPS_SCRIPT_URL.trim();
  const hasRealSheetId =
    Boolean(config.SPREADSHEET_ID) && !config.SPREADSHEET_ID.includes('REPLACE_WITH');
  if (!endpoint || !hasRealSheetId) {
    return { ok: true, message: 'Removed from local session preview.' };
  }

  const sheetId = config.SPREADSHEET_ID;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'delete',
      token: config.PHASE_2_SHARED_SECRET,
      sheetId,
      tabName: config.TAB_NAME,
      partyId,
      rowNumber,
      partyName,
    }),
  });

  if (!response.ok) {
    throw new Error(`Dispatch DELETE failed (${response.status} ${response.statusText}).`);
  }

  const data = (await response.json()) as { ok?: boolean; error?: string; message?: string };
  if (data.ok === false || data.error) {
    throw new Error(data.error || data.message || 'Apps Script rejected dispatch delete.');
  }

  return { ok: true, message: data.message || 'Deleted dispatch record from Google Sheet.' };
}
