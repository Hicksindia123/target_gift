import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { read, utils } from 'xlsx';

const VIRTUAL_XLSX_ID = 'virtual:xlsx-data';
const RESOLVED_VIRTUAL_XLSX_ID = '\0' + VIRTUAL_XLSX_ID;

/**
 * Reads `TAB_NAME` from `src/config.ts` so changing TAB_NAME in config.ts
 * automatically controls which tab the build-time XLSX reader extracts.
 */
function readConfiguredTabName(rootDir: string): string {
  try {
    const configPath = path.resolve(rootDir, 'src/config.ts');
    const content = fs.readFileSync(configPath, 'utf-8');
    const match = content.match(/TAB_NAME\s*:\s*['"`]([^'"`]+)['"`]/);
    if (match?.[1]) return match[1];
  } catch {
    // Fall back to default tab name
  }
  return 'Data';
}

/**
 * Vite plugin that reads `/public/data/export.xlsx` at build time using SheetJS
 * and emits column-letter-keyed JSON rows (`{ _row, A, B, C, ... }`).
 */
function xlsxBuildTimePlugin(): Plugin {
  let rootDir = process.cwd();
  return {
    name: 'xlsx-build-time-loader',
    configResolved(config) {
      rootDir = config.root;
    },
    resolveId(id) {
      if (id === VIRTUAL_XLSX_ID) {
        return RESOLVED_VIRTUAL_XLSX_ID;
      }
      return null;
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_XLSX_ID) return null;

      const xlsxPath = path.resolve(rootDir, 'public/data/export.xlsx');
      if (!fs.existsSync(xlsxPath)) {
        return `export default { tabName: 'Data', rows: [], missingFile: true };`;
      }

      const tabName = readConfiguredTabName(rootDir);
      const workbook = read(fs.readFileSync(xlsxPath), { type: 'buffer', raw: true });
      const targetSheetName = workbook.Sheets[tabName] ? tabName : workbook.SheetNames[0];
      const sheet = workbook.Sheets[targetSheetName];

      if (!sheet) {
        return `export default { tabName: ${JSON.stringify(tabName)}, rows: [], missingFile: false };`;
      }

      const rawRows = utils.sheet_to_json<Record<string, unknown>>(sheet, {
        header: 'A',
        raw: true,
        defval: null,
      });

      const rows = rawRows
        .map((row, idx) => {
          const cleaned: Record<string, unknown> = { _row: idx + 1 };
          let hasAnyValue = false;
          for (const [col, val] of Object.entries(row)) {
            if (val !== null && val !== undefined && String(val).trim() !== '') {
              cleaned[col] = val;
              hasAnyValue = true;
            }
          }
          return hasAnyValue ? cleaned : null;
        })
        .filter(Boolean);

      return `export default ${JSON.stringify({
        tabName: targetSheetName,
        generatedAt: new Date().toISOString(),
        rows,
      })};`;
    },
  };
}

export default defineConfig({
  // Project-pages base path: overridden in GitHub Actions via VITE_BASE_PATH=/<repo>/
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), tailwindcss(), xlsxBuildTimePlugin()],
});
