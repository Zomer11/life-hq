import { config } from '../config.js'

/**
 * Webz.io News API Lite — server-side only.
 * Docs pattern: /newsApiLite?token=...&q=...
 */

const CACHE_MS = 15 * 60 * 1000
let cache = { at: 0, articles: [] }

function mapArticle(a) {
  const ent = a.entities || {}
  const sentiment = a.sentiment || a.thread?.sentiment || null
  return {
    id: a.uuid || a.url || a.title,
    title: a.title || a.thread?.title || 'Untitled',
    url: a.url || a.thread?.url || '',
    published: a.published || a.thread?.published || null,
    site: a.thread?.site_full || a.site || a.thread?.site || '',
    text: (a.text || a.highlightText || '').slice(0, 400),
    country: a.thread?.country || a.country || null,
    language: a.language || a.thread?.language || null,
    sentiment: sentiment,
    categories: a.categories || a.thread?.categories || [],
  }
}

function impactFromSentiment(sentiment) {
  if (sentiment == null || Number.isNaN(Number(sentiment))) {
    return { economy: 40, markets: 35, label: 'unclear' }
  }
  const s = Number(sentiment)
  // Webz sentiment often -1..1
  const neg = s < 0 ? Math.abs(s) : 0
  const economy = Math.round(30 + neg * 60)
  const markets = Math.round(25 + neg * 55)
  return {
    economy: Math.min(100, economy),
    markets: Math.min(100, markets),
    label: s < -0.2 ? 'negative' : s > 0.2 ? 'positive' : 'neutral',
  }
}

export async function fetchWorldNews({ q = 'economy OR geopolitics OR markets', size = 10 } = {}) {
  if (!config.webzToken) {
    return { ok: false, error: 'WEBZ_API_TOKEN not set', articles: [] }
  }

  if (Date.now() - cache.at < CACHE_MS && cache.articles.length) {
    return { ok: true, cached: true, articles: cache.articles }
  }

  const url = new URL('https://api.webz.io/newsApiLite')
  url.searchParams.set('token', config.webzToken)
  url.searchParams.set('q', q)
  url.searchParams.set('sort', 'published')
  url.searchParams.set('order', 'desc')
  url.searchParams.set('size', String(Math.min(10, size)))

  const res = await fetch(url)
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    return { ok: false, error: `Webz ${res.status}: ${text.slice(0, 200)}`, articles: [] }
  }

  const data = await res.json()
  const posts = data.posts || data.articles || []
  const articles = posts.map(mapArticle).map((a) => ({
    ...a,
    impact: impactFromSentiment(a.sentiment),
    whyItMatters: a.text
      ? a.text.slice(0, 180)
      : 'Tracked for situational awareness — open source for full context.',
  }))

  cache = { at: Date.now(), articles }
  return { ok: true, cached: false, totalResults: data.totalResults, articles }
}

export function countryBuckets(articles) {
  const map = new Map()
  for (const a of articles) {
    const c = (a.country || 'GLOBAL').toUpperCase()
    if (!map.has(c)) map.set(c, [])
    map.get(c).push(a)
  }
  return [...map.entries()]
    .map(([country, items]) => ({
      country,
      count: items.length,
      latest: items[0],
      sentiment: summarizeSentiment(items),
    }))
    .sort((a, b) => b.count - a.count)
}

function summarizeSentiment(items) {
  let pos = 0
  let neu = 0
  let neg = 0
  for (const a of items) {
    const s = Number(a.sentiment)
    if (Number.isNaN(s)) {
      neu++
      continue
    }
    if (s > 0.2) pos++
    else if (s < -0.2) neg++
    else neu++
  }
  const n = Math.max(1, pos + neu + neg)
  return {
    positive: Math.round((pos / n) * 100),
    neutral: Math.round((neu / n) * 100),
    negative: Math.round((neg / n) * 100),
  }
}
