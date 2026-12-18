import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { getResume } from '../lib/resume.mjs';
import { getWorks } from '../lib/works.mjs';
import { render } from '../lib/render.mjs';
import { publishPair } from '../lib/pdf-store.mjs';

await import('../server.js');
await delay(2500);
let lastKey;
for (;;) {
  try {
    const content = await Promise.all([getResume(), getWorks()]);
    // 同名封面也可能被替換，每小時重新整理。
    const key = createHash('sha256')
      .update(JSON.stringify([content, Math.floor(Date.now() / 3600000)]))
      .digest('hex');
    if (lastKey !== key) {
      await publishPair(process.env.PDF_DIR, render);
      lastKey = key;
      console.info('Published both resume PDFs');
    }
    await writeFile('/tmp/pdf-ready', 'ok');
    await delay(60000);
  } catch (error) {
    console.error('PDF refresh failed', error.name);
    await delay(30000);
  }
}
