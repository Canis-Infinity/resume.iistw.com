import puppeteer from 'puppeteer-core';
import { createHash } from 'node:crypto';
import { getWorks } from '@/lib/works.mjs';
import { getResume } from '@/lib/resume.mjs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const cache = new Map();
let active = false;

export async function GET(request) {
  const lang = new URL(request.url).searchParams.get('lang') || 'tw';
  if (!['tw', 'en'].includes(lang))
    return Response.json({ message: 'Invalid language' }, { status: 400 });
  let browser;
  try {
    const [works, data] = await Promise.all([getWorks(), getResume()]);
    const key = createHash('sha256').update(JSON.stringify({ works, data, lang })).digest('hex');
    const hit = cache.get(lang);
    if (process.env.NODE_ENV === 'production' && hit?.key === key && hit.expires > Date.now())
      return pdfResponse(hit.bytes, lang);
    if (active)
      return Response.json(
        { message: 'PDF is being generated. Please retry shortly.' },
        { status: 503, headers: { 'Retry-After': '5' } },
      );
    active = true;
    try {
      browser = await puppeteer.launch({
        executablePath:
          process.env.CHROMIUM_PATH ||
          (process.platform === 'win32'
            ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
            : '/usr/bin/chromium'),
        headless: true,
        args:
          process.env.CHROMIUM_NO_SANDBOX === 'true'
            ? ['--no-sandbox', '--disable-dev-shm-usage']
            : ['--disable-dev-shm-usage'],
      });
      const page = await browser.newPage();
      const base = `http://127.0.0.1:${process.env.PORT || '6012'}`;
      await page.setRequestInterception(true);
      page.on('request', (req) => {
        const url = new URL(req.url());
        if (
          url.origin === base ||
          url.protocol === 'data:' ||
          (url.origin === 'https://api.iistw.com' && url.pathname.startsWith('/works/'))
        )
          req.continue();
        else req.abort();
      });
      const response = await page.goto(`${base}/print?lang=${lang}`, {
        waitUntil: 'networkidle0',
        timeout: 60000,
      });
      if (!response.ok()) throw new Error('Print page unavailable');
      await page.waitForSelector('#pdf-ready', { timeout: 10000 });
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map((img) => img.decode()));
      });
      const bytes = Buffer.from(
        await page.pdf({
          format: 'A4',
          preferCSSPageSize: true,
          printBackground: true,
          displayHeaderFooter: true,
          headerTemplate: '<span></span>',
          footerTemplate:
            '<div style="width:100%;font-size:8px;color:#7b8492;padding:0 38px;display:flex;justify-content:space-between"><span>Canis Chang · resume.iistw.com</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
        }),
      );
      cache.set(lang, { key, bytes, expires: Date.now() + 300000 });
      return pdfResponse(bytes, lang);
    } finally {
      try {
        await browser?.close();
      } finally {
        active = false;
      }
    }
  } catch (error) {
    console.error('PDF generation failed:', error.message);
    return Response.json({ message: 'Unable to generate PDF. Please try again.' }, { status: 503 });
  }
}
function pdfResponse(bytes, lang) {
  return new Response(bytes, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="resume-${lang}.pdf"`,
      'Cache-Control': 'no-store',
    },
  });
}
