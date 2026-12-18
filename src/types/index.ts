export type DataSourceType = 'appsScript' | 'xlsx';

export type GiftStackingMode = 'supersede' | 'additive';

export type Role = 'SUPER_ADMIN' | 'ADMIN';

export type Permission =
  | 'view'
  | 'filter'
  | 'export'
  | 'dispatch:write'
  | 'dispatch:delete'
  | 'config:edit'
  | 'users:manage';

export type Tier = 'NONE' | 'STANDARD' | 'STANDARD_DMT' | 'ALT' | 'ALT_DMT';

export type GiftKind = 'NUMERIC' | 'ITEM' | 'NONE';

export interface ColumnMap {
  partyName: string;
  city: string;
  state: string;
  standardTarget: string;
  giftStandard: string;
  dmtTargetQty: string;
  giftStandardDmt: string;
  altTarget: string;
  giftAlt: string;
  altDmtQty: string;
  giftAltDmt: string;
  saleSoFar: string;
  dmtSoldQty: string;
}

export interface CredentialEntry {
  username: string;
  password: string;
  role: Role;
  displayName: string;
}

export interface PartyInputRow {
  id: string;
  rowNumber: number;
  partyName: string;
  city: string;
  state: string;
  standardTarget: number | null;
  giftStandard: number | null;
  giftStandardLabel?: string | null;
  dmtTargetQty: number | null;
  giftStandardDmt: number | null;
  giftStandardDmtLabel?: string | null;
  altTarget: number | null;
  giftAlt: number | null;
  giftAltLabel?: string | null;
  altDmtQty: number | null;
  giftAltDmt: number | null;
  giftAltDmtLabel?: string | null;
  saleSoFar: number | null;
  dmtSoldQty: number | null;
}

export interface TierProgress {
  saleVsStandardPct: number | null;
  saleVsAltPct: number | null;
  dmtVsStandardPct: number | null;
  dmtVsAltPct: number | null;
}

export interface NextUnlockAnalysis {
  nextTier: Exclude<Tier, 'NONE'> | null;
  nextTierLabel: string | null;
  saleRemaining: number | null;
  dmtRemaining: number | null;
  progressToNextPct: number | null;
  text: string;
}

export interface EligibilityResult {
  tier: Tier;
  tierRank: number;
  tierShortLabel: string;
  humanLabel: string;
  giftValue: number | null;
  giftLabel: string | null;
  giftKind: GiftKind;
  saleMetStandard: boolean;
  dmtMetStandard: boolean;
  saleMetAlt: boolean;
  dmtMetAlt: boolean;
  progress: TierProgress;
  nextUnlock: NextUnlockAnalysis;
}

export interface PartyRecord extends PartyInputRow {
  eligibility: EligibilityResult;
}

export interface DataSourceMeta {
  source: DataSourceType;
  isSampleFallback: boolean;
  spreadsheetId?: string;
  spreadsheetName?: string;
  periodLabel?: string;
  tabName: string;
  fetchedAt: string;
  rowCount: number;
  skippedRows: number;
}

export type DispatchStatus = 'pending' | 'dispatched' | 'delivered';

export interface DispatchRecord {
  partyId: string;
  rowNumber?: number;
  partyName: string;
  giftSent: boolean;
  delivered: boolean;
  docketNo: string;
  challanNo: string;
  dispatchDate: string;
  courier: string;
  notes: string;
  status: DispatchStatus;
  markedBy: string;
  role: Role;
  timestamp: string;
}
