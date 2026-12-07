import fs from 'node:fs';
import { Browser, chromium } from 'playwright-core';

export type PdfBrowserMode = 'remote' | 'local' | 'bundled' | 'none';

export const CHROMIUM_ARGS = [
  '--no-sandbox',
  '--disable-setuid-sandbox',
  '--disable-dev-shm-usage',
  '--disable-gpu',
  '--disable-software-rasterizer',
  '--no-zygote',
  '--no-first-run',
  '--disable-extensions',
  '--disable-background-networking',
  '--disable-sync',
  '--mute-audio',
  '--js-flags=--max-old-space-size=128',
];

export class PdfBrowserUnavailableError extends Error {
  constructor(message = 'PDF browser not available') {
    super(message);
    this.name = 'PdfBrowserUnavailableError';
  }
}

interface BundledChromiumModule {
  args?: string[];
  executablePath: () => Promise<string>;
  headless?: boolean | 'shell';
}

async function getBundledChromiumModule(): Promise<BundledChromiumModule | null> {
  try {
    const pkgName = ['@sparticuz', 'chromium'].join('/');
    const mod = (await import(/* webpackIgnore: true */ pkgName)) as {
      default?: BundledChromiumModule;
    } & Partial<BundledChromiumModule>;
    const resolved = (mod.default ?? mod) as Partial<BundledChromiumModule>;
    return typeof resolved?.executablePath === 'function'
      ? (resolved as BundledChromiumModule)
      : null;
  } catch {
    return null;
  }
}

export async function detectPdfBrowserMode(): Promise<PdfBrowserMode> {
  if (process.env.BROWSER_WS_ENDPOINT?.trim()) {
    return 'remote';
  }
  const chromePath = process.env.CHROME_PATH?.trim();
  if (chromePath && fs.existsSync(chromePath)) {
    return 'local';
  }
  if (await getBundledChromiumModule()) {
    return 'bundled';
  }
  return 'none';
}

export interface ManagedPdfBrowser {
  browser: Browser;
  mode: Exclude<PdfBrowserMode, 'none'>;
  close: () => Promise<void>;
}

/**
 * Resolves and connects/launches the PDF Chromium browser cleanly:
 *   a) Remote browser via BROWSER_WS_ENDPOINT (Browserless.io CDP)
 *   b) Local system Chromium via CHROME_PATH (Render/Docker/VPS)
 *   c) Bundled @sparticuz/chromium fallback
 *   d) Throws PdfBrowserUnavailableError("PDF browser not available") if none work
 */
export async function getPdfBrowser(): Promise<ManagedPdfBrowser> {
  const errors: string[] = [];

  // a) Primary Hostinger route: Remote CDP browser (e.g. Browserless.io)
  const wsEndpoint = process.env.BROWSER_WS_ENDPOINT?.trim();
  if (wsEndpoint) {
    try {
      const browser = await chromium.connectOverCDP(wsEndpoint, { timeout: 25000 });
      return {
        browser,
        mode: 'remote',
        close: async () => {
          await browser.close().catch(() => {});
        },
      };
    } catch (err) {
      errors.push(`remote CDP failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // b) Secondary Render/VPS route: Local Chromium at CHROME_PATH
  const chromePath = process.env.CHROME_PATH?.trim();
  if (chromePath && fs.existsSync(chromePath)) {
    try {
      const browser = await chromium.launch({
        headless: true,
        executablePath: chromePath,
        args: CHROMIUM_ARGS,
      });
      return {
        browser,
        mode: 'local',
        close: async () => {
          await browser.close().catch(() => {});
        },
      };
    } catch (err) {
      errors.push(`CHROME_PATH failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // c) Fallback: Bundled @sparticuz/chromium (optional dependency)
  const sparticuz = await getBundledChromiumModule();
  if (sparticuz) {
    try {
      const execPath = await sparticuz.executablePath();
      if (execPath && fs.existsSync(execPath)) {
        const browser = await chromium.launch({
          headless: true,
          executablePath: execPath,
          args: [...(sparticuz.args ?? []), ...CHROMIUM_ARGS],
        });
        return {
          browser,
          mode: 'bundled',
          close: async () => {
            await browser.close().catch(() => {});
          },
        };
      }
      errors.push('@sparticuz/chromium binary missing for this platform');
    } catch (err) {
      errors.push(`bundled chromium failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // d) No browser available
  throw new PdfBrowserUnavailableError(
    errors.length > 0 ? `PDF browser not available (${errors.join('; ')})` : 'PDF browser not available'
  );
}
