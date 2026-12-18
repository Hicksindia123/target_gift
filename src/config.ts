import type { ColumnMap, CredentialEntry, DataSourceType, GiftStackingMode } from './types';

/**
 * ============================================================================
 * CENTRAL CONFIGURATION — src/config.ts
 * ============================================================================
 * This is the ONLY file you need to edit when rolling over to a new quarter
 * or pointing to a different spreadsheet.
 * ============================================================================
 */
export const config = {
  /**
   * Google Spreadsheet ID from the URL:
   * https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit
   * Change this single ID when a new quarter's sheet is created.
   */
  SPREADSHEET_ID: '1FCG_fg11Ssmh4quVx7LKWlcaffALDhqNR-jd8IQz4Ok',

  /**
   * Worksheet tab name containing party targets & sales.
   * Used by both the Apps Script adapter (?tab=...) and the build-time XLSX loader.
   */
  TAB_NAME: 'Data',

  /**
   * Active data adapter:
   * - 'appsScript': Fetches live JSON from APPS_SCRIPT_URL at runtime
   *                 (automatically falls back to /data/sample.json if APPS_SCRIPT_URL is empty).
   * - 'xlsx':       Uses JSON extracted at build time from /public/data/export.xlsx via SheetJS.
   */
  DATA_SOURCE: 'appsScript' as DataSourceType,

  /**
   * Deployed Google Apps Script Web App URL (ending in /exec).
   * Deployed via `clasp` (scriptId in .clasp.json).
   * Leave empty ('') or keep placeholder SPREADSHEET_ID to run on /public/data/sample.json.
   */
  APPS_SCRIPT_URL:
    'https://script.google.com/macros/s/AKfycbwgRh12zBT6XkTUPCOVPXDH-9BTFP8ZCATsk0jXuAK6m-OoSP9exjU9W_wXI9C6ezxlTg/exec',

  /**
   * Human-readable period label displayed in the dashboard header and exports.
   */
  PERIOD_LABEL: 'Oct–Dec 2026',

  /**
   * Currency code and formatting locale.
   * 'INR' uses Indian numbering (₹ with lakh/crore grouping via en-IN).
   */
  CURRENCY: 'INR' as const,
  CURRENCY_SYMBOL: '₹',
  LOCALE: 'en-IN',

  /**
   * Column letter mapping for the "Data" tab (1 row per party).
   * If a future sheet shifts columns, update ONLY this map.
   */
  COLUMN_MAP: {
    partyName: 'B',
    city: 'C',
    state: 'D',
    standardTarget: 'E',
    giftStandard: 'G',
    dmtTargetQty: 'H',
    giftStandardDmt: 'I',
    altTarget: 'J',
    giftAlt: 'K',
    altDmtQty: 'L',
    giftAltDmt: 'M',
    saleSoFar: 'P',
    dmtSoldQty: 'Q',
  } satisfies ColumnMap,

  /**
   * Gift stacking rule when an Alternate tier is achieved:
   * - 'supersede' (default): Final gift is the gift of the highest achieved tier.
   * - 'additive': If an ALT tier is reached (and standard target is met),
   *               final gift = standard-tier gift + alt-tier gift.
   */
  GIFT_STACKING: 'supersede' as GiftStackingMode,

  /**
   * Dispatch & Delivery Tracking feature flag.
   * Controls whether users can record "Gift Sent" and "Delivered" responses
   * to the "Dispatches" tab and Data sheet columns X-AC via Apps Script doPost.
   */
  ENABLE_PHASE_2_DISPATCH: true,

  /**
   * Shared secret token sent to Apps Script doPost for Phase 2 dispatch mutations.
   * Must match the `DISPATCH_SHARED_SECRET` Script Property in Google Apps Script.
   */
  PHASE_2_SHARED_SECRET: 'pged_2026_k9X4mQ8vR2nL7wP5',

  /**
   * Static-host convenience login credentials.
   * NOTE: On GitHub Pages (static hosting), client-side credentials are a convenience gate,
   * NOT hardened security. See README for private-repo & Apps Script verification guidance.
   */
  AUTH_CREDENTIALS: [
    {
      username: 'superadmin',
      password: 'SuperAdmin@2026',
      role: 'SUPER_ADMIN',
      displayName: 'Super Admin',
    },
    {
      username: 'admin',
      password: 'Admin@2026',
      role: 'ADMIN',
      displayName: 'Operations Admin',
    },
  ] satisfies CredentialEntry[],
} as const;

export type AppConfig = typeof config;
