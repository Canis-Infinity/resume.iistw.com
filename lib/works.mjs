export function safeLink(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

export function normalizeWorks(items) {
  return items
    .filter((item) => item.showOnResume === true)
    .map((item) => {
      let tags = [];
      try {
        tags = typeof item.tags === 'string' ? JSON.parse(item.tags) : item.tags;
      } catch {}
      return {
        id: String(item._id),
        title: item.title,
        content: item.content,
        cover: /^\/works\/[a-zA-Z0-9_.%\-]+$/.test(item.cover || '')
          ? `https://api.iistw.com${item.cover}`
          : '',
        tags: Array.isArray(tags) ? tags.filter((tag) => typeof tag === 'string') : [],
        links: Object.entries(item.link || {})
          .filter(([key]) => ['demo', 'github', 'blog'].includes(key))
          .map(([key, url]) => ({
            label: { demo: 'Demo', github: 'GitHub', blog: 'Blog' }[key],
            url: safeLink(url),
          }))
          .filter((link) => link.url),
      };
    });
}

export async function getWorks() {
  if (process.env.NODE_ENV !== 'production' && process.env.WORKS_PREVIEW_FILE) {
    const { readFile } = await import('node:fs/promises');
    return normalizeWorks(JSON.parse(await readFile(process.env.WORKS_PREVIEW_FILE, 'utf8')));
  }
  const base = process.env.BACKEND_API_BASE_URL || 'https://api.iistw.com';
  const response = await fetch(`${base}/api/works?resume=true`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('無法取得作品資料');
  const result = await response.json();
  if (!Array.isArray(result.data)) throw new Error('作品資料格式錯誤');
  return normalizeWorks(result.data);
}
