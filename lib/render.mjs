import puppeteer from 'puppeteer-core';
export async function render(lang) {
  let browser;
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
    return bytes;
  } finally {
    await browser?.close();
  }
}
