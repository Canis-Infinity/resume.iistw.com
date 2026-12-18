import { mkdtemp, writeFile, rename, readFile, rm, readdir } from 'node:fs/promises';
import path from 'node:path';

export async function readPdf(root, lang) {
  if (!['tw', 'en'].includes(lang)) throw new Error('Invalid language');
  for (let attempt = 0; ; attempt++) {
    const name = await readFile(path.join(root, 'current'), 'utf8');
    if (!/^edition-[a-zA-Z0-9]{6}$/.test(name)) throw new Error('Invalid edition');
    try {
      return await readFile(path.join(root, name, lang + '.pdf'));
    } catch (error) {
      if (attempt || error.code !== 'ENOENT') throw error;
    }
  }
}

export async function publishPair(root, render) {
  const dir = await mkdtemp(path.join(root, 'edition-'));
  const link = dir + '.tmp';
  try {
    for (const lang of ['tw', 'en']) {
      const data = await render(lang);
      if (data.subarray(0, 5).toString() !== '%PDF-' || !data.subarray(-1024).includes('%%EOF'))
        throw new Error('Incomplete PDF');
      await writeFile(path.join(dir, lang + '.pdf'), data);
    }
    await writeFile(link, path.basename(dir));
    await rename(link, path.join(root, 'current'));
  } catch (error) {
    await rm(link, { force: true });
    await rm(dir, { recursive: true, force: true });
    throw error;
  }
  // 只清除本服務先前生成的版本，讀取中的檔案描述符仍然有效。
  for (const name of await readdir(root)) {
    if (/^edition-[a-zA-Z0-9]{6}$/.test(name) && name !== path.basename(dir))
      await rm(path.join(root, name), { recursive: true, force: true });
  }
}
