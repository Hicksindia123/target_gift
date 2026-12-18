/// <reference types="vite/client" />

declare module 'virtual:xlsx-data' {
  export interface VirtualXlsxPayload {
    tabName: string;
    generatedAt?: string;
    missingFile?: boolean;
    rows: Array<Record<string, unknown>>;
  }
  const data: VirtualXlsxPayload;
  export default data;
}
