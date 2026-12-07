import { Page } from 'playwright-core';
import { getPdfBrowser, PdfBrowserUnavailableError } from '../browser';
import { renderReportHtml } from './template';
import { AgencySettingsData, ReportSlots } from './types';

export { PdfBrowserUnavailableError };

export interface SlotOverflowItem {
  slot: string;
  scrollWidth: number;
  clientWidth: number;
  scrollHeight: number;
  clientHeight: number;
  currentText: string;
}

async function detectOverflowOnLoadedPage(page: Page): Promise<SlotOverflowItem[]> {
  return page.evaluate(() => {
    const items: Array<{
      slot: string;
      scrollWidth: number;
      clientWidth: number;
      scrollHeight: number;
      clientHeight: number;
      currentText: string;
    }> = [];
    const nodes = document.querySelectorAll<HTMLElement>('[data-slot]');
    nodes.forEach((el) => {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return;
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      const sw = el.scrollWidth;
      const sh = el.scrollHeight;
      if ((cw > 0 && sw > cw + 2) || (ch > 0 && sh > ch + 2)) {
        items.push({
          slot: el.getAttribute('data-slot') || 'unknown',
          scrollWidth: sw,
          clientWidth: cw,
          scrollHeight: sh,
          clientHeight: ch,
          currentText: (el.innerText || '').trim().slice(0, 120),
        });
      }
    });
    return items;
  });
}

let browserQueue: Promise<void> = Promise.resolve();

function withBrowserLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = browserQueue.then(fn, fn);
  browserQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export async function generateReportPdfBuffer(
  slots: ReportSlots,
  agency: AgencySettingsData,
  options?: {
    onOverflowRetry?: (overflows: SlotOverflowItem[]) => Promise<ReportSlots | null>;
    onSlotsFinalized?: (finalSlots: ReportSlots, remainingOverflows: SlotOverflowItem[]) => void;
  }
): Promise<Buffer> {
  return withBrowserLock(async () => {
    // Always inline base64 fonts & images so remote Browserless.io & bundled Chromium render identically
    const renderOpts = {
      inlineLocalAssets: true,
      skipFontInlining: false,
    };

    const { browser, close } = await getPdfBrowser();
    let page: Page | null = null;
    try {
      const context =
        browser.contexts()[0] ??
        (await browser.newContext({
          viewport: { width: 924, height: 1308 },
          deviceScaleFactor: 2,
        }));
      page = await context.newPage();
      await page.setViewportSize({ width: 924, height: 1308 });
      await page.emulateMedia({ media: 'print' });

      let activeSlots = slots;
      let html = renderReportHtml(activeSlots, agency, renderOpts);

      const loadHtml = async (content: string) => {
        await page!.setContent(content, { waitUntil: 'load' });
        await page!.evaluate(() => document.fonts.ready);
      };

      await loadHtml(html);

      let overflows = await detectOverflowOnLoadedPage(page);
      if (overflows.length > 0 && options?.onOverflowRetry) {
        for (let attempt = 0; attempt < 3 && overflows.length > 0; attempt++) {
          const nextSlots = await options.onOverflowRetry(overflows);
          if (!nextSlots) break;
          activeSlots = nextSlots;
          html = renderReportHtml(activeSlots, agency, renderOpts);
          await loadHtml(html);
          overflows = await detectOverflowOnLoadedPage(page);
        }
      }
      html = '';
      options?.onSlotsFinalized?.(activeSlots, overflows);

      return Buffer.from(
        await page.pdf({
          width: '9.6267in',
          height: '13.6233in',
          printBackground: true,
          margin: { top: '0in', right: '0in', bottom: '0in', left: '0in' },
          preferCSSPageSize: true,
        })
      );
    } finally {
      if (page) {
        await page.close().catch(() => {});
      }
      await close();
    }
  });
}
