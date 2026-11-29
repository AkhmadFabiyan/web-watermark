import { ImageResponse } from 'next/og.js'; // .js: next has no exports map, plain Node ESM needs the extension
import { createElement as h } from 'react';

export const OG_PATH = '/watermark-og';
const DEFAULT_COLOR = '#0f172a';

/** Adds the generated OG image only when the metadata has no social image of its own. */
export function withOg(metadata = {}) {
  if (metadata.openGraph?.images || metadata.twitter?.images) return metadata;
  return {
    ...metadata,
    openGraph: { ...metadata.openGraph, images: [{ url: OG_PATH, width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', ...metadata.twitter },
  };
}

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((m) => [m[1].toLowerCase(), decode(m[2] ?? m[3])]));

/** Name, description, theme color and logo URL as the site's own homepage HTML declares them. */
export function readSite(html, origin) {
  const meta = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const a = attrs(tag);
    const key = (a.property || a.name || '').toLowerCase();
    if (key && a.content && !(key in meta)) meta[key] = a.content.trim();
  }
  const links = (html.match(/<link\b[^>]*>/gi) ?? []).map(attrs).filter((a) => /icon/i.test(a.rel ?? '') && /\.(png|jpe?g|svg)(\?|$)/i.test(a.href ?? ''));
  const logo = links.find((a) => /apple-touch-icon/i.test(a.rel)) ?? links[0];
  const title = decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? '').trim();
  const color = meta['theme-color'] ?? '';
  return {
    name: (meta['og:site_name'] || title || new URL(origin).hostname).slice(0, 80),
    desc: (meta.description || meta['og:description'] || '').slice(0, 200),
    color: /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color) ? color : DEFAULT_COLOR,
    logo: logo ? new URL(logo.href, origin).href : null,
  };
}

async function asDataUri(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    const type = res.headers.get('content-type')?.split(';')[0] ?? '';
    const buf = Buffer.from(await res.arrayBuffer());
    return res.ok && /^image\/(png|jpeg|svg\+xml)$/.test(type) && buf.length < 1_000_000 ? `data:${type};base64,${buf.toString('base64')}` : null;
  } catch {
    return null; // a broken logo falls back to the initial badge instead of failing the whole image
  }
}

/** Route handler: app/watermark-og/route.ts -> export { GET } from '@akhmadfabiyan/web-watermark/og' */
export async function GET(request) {
  const origin = new URL(request.url).origin;
  const html = await fetch(`${origin}/`, { signal: AbortSignal.timeout(5000) }).then((r) => r.text()).catch(() => '');
  const site = readSite(html, origin);
  const logo = site.logo && (await asDataUri(site.logo));
  const hex = site.color.length === 4 ? site.color.replace(/\w/g, '$&$&') : site.color;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const fg = (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? '#111827' : '#ffffff'; // readable on the theme color

  return new ImageResponse(
    h('div', { style: { width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 90px', background: site.color, color: fg, position: 'relative' } },
      h('div', { style: { position: 'absolute', left: 850, top: -200, width: 560, height: 560, borderRadius: 9999, background: fg, opacity: 0.07 } }),
      logo
        ? h('img', { src: logo, width: 150, height: 150, style: { objectFit: 'contain' } })
        : h('div', { style: { width: 150, height: 150, borderRadius: 9999, background: fg, color: site.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 72 } }, site.name.charAt(0).toUpperCase()),
      h('div', { style: { fontSize: 64, marginTop: 36, lineHeight: 1.15 } }, site.name),
      site.desc && h('div', { style: { fontSize: 30, marginTop: 18, lineHeight: 1.5, opacity: 0.8, display: 'block', lineClamp: 3 } }, site.desc),
    ),
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800' } },
  );
}
