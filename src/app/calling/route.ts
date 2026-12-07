import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

let cachedHtml: string | null = null;

function loadCallingHtml(): string {
  if (cachedHtml && process.env.NODE_ENV === 'production') {
    return cachedHtml;
  }
  const filePath = path.join(process.cwd(), 'src', 'app', 'calling', 'calling-ui.html');
  const html = fs.readFileSync(filePath, 'utf8');
  cachedHtml = html;
  return html;
}

export async function GET() {
  const html = loadCallingHtml();
  return new NextResponse(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
