import { config } from '../config';
import { computeEligibility, type ComputeEligibilityOptions } from '../engine/computeEligibility';
import { parseGiftCell, parseNumber, parseText } from '../lib/parseNumber';
import type { ColumnMap, PartyInputRow, PartyRecord } from '../types';

function readCell(rawRow: Record<string, unknown>, colKey: string): unknown {
  if (colKey in rawRow) {
    return rawRow[colKey];
  }
  const cols = rawRow.cols;
  if (cols && typeof cols === 'object' && colKey in (cols as Record<string, unknown>)) {
    return (cols as Record<string, unknown>)[colKey];
  }
  return undefined;
}

function isLikelyHeaderRow(
  partyName: string,
  stdTargetRaw: unknown,
  saleRaw: unknown,
  rowIndex: number
): boolean {
  const normalized = partyName.toLowerCase().trim();
  const isHeaderToken =
    normalized === 'party' ||
    normalized === 'party name' ||
    normalized === 'dealer' ||
    normalized === 'dealer name';

  if (!isHeaderToken) return false;

  // Confirm numeric target/sale cells are also non-numeric header strings or row 1
  const targetIsNum = parseNumber(stdTargetRaw) !== null;
  const saleIsNum = parseNumber(saleRaw) !== null;
  return rowIndex === 0 || (!targetIsNum && !saleIsNum);
}

function makeStableId(rowNumber: number, partyName: string): string {
  const slug = partyName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  return `p-${rowNumber}-${slug || 'party'}`;
}

export interface MapRowsResult {
  parties: PartyInputRow[];
  skippedRows: number;
}

/**
 * Maps raw column-letter-keyed rows from either Apps Script, XLSX, or sample.json
 * into normalized `PartyInputRow` objects using `config.COLUMN_MAP`.
 * Automatically detects and skips header rows and blank/non-party rows.
 */
export function mapRawRowsToParties(
  rawRows: Array<Record<string, unknown>>,
  columnMap: ColumnMap = config.COLUMN_MAP
): MapRowsResult {
  const parties: PartyInputRow[] = [];
  let skippedRows = 0;

  rawRows.forEach((rawRow, idx) => {
    const rowNumber =
      typeof rawRow._row === 'number' && Number.isFinite(rawRow._row) ? rawRow._row : idx + 1;

    const partyName = parseText(readCell(rawRow, columnMap.partyName));
    if (!partyName) {
      skippedRows += 1;
      return;
    }

    const stdTargetRaw = readCell(rawRow, columnMap.standardTarget);
    const saleRaw = readCell(rawRow, columnMap.saleSoFar);

    if (isLikelyHeaderRow(partyName, stdTargetRaw, saleRaw, idx)) {
      skippedRows += 1;
      return;
    }

    const giftStd = parseGiftCell(readCell(rawRow, columnMap.giftStandard));
    const giftStdDmt = parseGiftCell(readCell(rawRow, columnMap.giftStandardDmt));
    const giftAlt = parseGiftCell(readCell(rawRow, columnMap.giftAlt));
    const giftAltDmt = parseGiftCell(readCell(rawRow, columnMap.giftAltDmt));

    parties.push({
      id: makeStableId(rowNumber, partyName),
      rowNumber,
      partyName,
      city: parseText(readCell(rawRow, columnMap.city)) || '—',
      state: parseText(readCell(rawRow, columnMap.state)) || '—',
      standardTarget: parseNumber(stdTargetRaw),
      giftStandard: giftStd.value,
      giftStandardLabel: giftStd.textLabel,
      dmtTargetQty: parseNumber(readCell(rawRow, columnMap.dmtTargetQty)),
      giftStandardDmt: giftStdDmt.value,
      giftStandardDmtLabel: giftStdDmt.textLabel,
      altTarget: parseNumber(readCell(rawRow, columnMap.altTarget)),
      giftAlt: giftAlt.value,
      giftAltLabel: giftAlt.textLabel,
      altDmtQty: parseNumber(readCell(rawRow, columnMap.altDmtQty)),
      giftAltDmt: giftAltDmt.value,
      giftAltDmtLabel: giftAltDmt.textLabel,
      saleSoFar: parseNumber(saleRaw),
      dmtSoldQty: parseNumber(readCell(rawRow, columnMap.dmtSoldQty)),
    });
  });

  return { parties, skippedRows };
}

/**
 * Evaluates eligibility across all mapped party rows.
 */
export function evaluateParties(
  parties: PartyInputRow[],
  opts?: ComputeEligibilityOptions
): PartyRecord[] {
  return parties.map((party) => ({
    ...party,
    eligibility: computeEligibility(party, opts),
  }));
}
