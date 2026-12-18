import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { publishPair, readPdf } from '../lib/pdf-store.mjs';
test('a failed refresh preserves both completed PDFs', async () => {
  const root = await mkdtemp(join(tmpdir(), 'pdf-test-'));
  try {
    const pdf = (lang) => Buffer.from('%PDF-1.7 ' + lang + ' %%EOF');
    await publishPair(root, pdf);
    await assert.rejects(
      publishPair(root, (lang) => (lang === 'en' ? Buffer.alloc(0) : pdf('next'))),
    );
    for (const lang of ['tw', 'en']) assert.deepEqual(await readPdf(root, lang), pdf(lang));
    await publishPair(root, (lang) => pdf('new-' + lang));
    assert.deepEqual(await readPdf(root, 'en'), pdf('new-en'));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
