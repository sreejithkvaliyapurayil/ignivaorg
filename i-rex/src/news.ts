export interface Headline {
  title: string;
  publisher: string;
  url: string;
  publishedAt: string;
}

function isHeadline(value: unknown): value is Headline {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<Headline>;
  return typeof item.title === 'string' && typeof item.publisher === 'string'
    && typeof item.publishedAt === 'string' && Number.isFinite(Date.parse(item.publishedAt))
    && typeof item.url === 'string' && item.url.startsWith('https://');
}

async function fetchNews(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('News feed unavailable.');
  const payload: { articles?: unknown } = await response.json();
  if (!Array.isArray(payload.articles)) throw new Error('News feed format invalid.');
  const cutoff = Date.now() - 14 * 86_400_000;
  return payload.articles.filter(isHeadline).filter(article => Date.parse(article.publishedAt) >= cutoff);
}

export async function readNews(signal: AbortSignal) {
  const remote = import.meta.env.VITE_IREX_NEWS_URL;
  if (typeof remote === 'string' && remote.startsWith('https://')) {
    const remoteRequest = new AbortController();
    const cancel = () => remoteRequest.abort();
    if (signal.aborted) cancel();
    signal.addEventListener('abort', cancel, { once: true });
    const timeout = window.setTimeout(cancel, 6000);
    try { return await fetchNews(remote, remoteRequest.signal); }
    catch (error) { if (signal.aborted) throw error; }
    finally {
      window.clearTimeout(timeout);
      signal.removeEventListener('abort', cancel);
    }
  }
  return fetchNews(import.meta.env.BASE_URL + 'news.json', signal);
}
