export async function getResume() {
  if (process.env.NODE_ENV !== 'production' && process.env.WORKS_PREVIEW_FILE) {
    const { readFile } = await import('node:fs/promises');
    return JSON.parse(await readFile(`${process.cwd()}/data/resume.json`, 'utf8'));
  }
  const base = process.env.BACKEND_API_BASE_URL || 'https://api.iistw.com';
  const response = await fetch(`${base}/api/resume`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('無法取得履歷內容');
  const result = await response.json();
  if (!result.data?.content?.tw || !result.data?.content?.en) throw new Error('履歷內容格式錯誤');
  return result.data.content;
}
