import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const affiliateHosts = new Set(['amzn.to', 'link.amazon']);

function isAffiliate(url) {
  const host = url.hostname.toLowerCase();
  if (affiliateHosts.has(host)) return true;
  return (host === 'www.amazon.com' || host === 'amazon.com') &&
    url.searchParams.get('tag') === 'askbeforeyoub-20';
}
const errors = [];
let checked = 0;

function decode(value) {
  return value
    .replace(/&#x([\da-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

async function scan(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await scan(file);
      continue;
    }
    if (!entry.name.endsWith('.html')) continue;
    const html = await readFile(file, 'utf8');
    for (const tag of html.matchAll(/<a\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)) {
      const attrs = {};
      const body = tag[0].slice(2, -1);
      for (const m of body.matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?/g)) {
        attrs[m[1].toLowerCase()] = decode(m[2] ?? m[3] ?? m[4] ?? '');
      }
      if (!attrs.href) continue;
      let affiliate;
      try {
        affiliate = isAffiliate(new URL(attrs.href, 'https://askbeforeyoubook.com'));
      } catch {
        continue;
      }
      if (!affiliate) continue;
      checked++;
      const rel = new Set((attrs.rel ?? '').toLowerCase().split(/\s+/));
      if (!rel.has('nofollow') || !rel.has('sponsored')) {
        errors.push(path.relative(root, file) + ': ' + tag[0]);
      }
    }
  }
}

await scan(root);
if (errors.length) {
  console.error('Affiliate links missing rel="nofollow sponsored":\n' + errors.join('\n'));
  process.exit(1);
}
console.log('Checked ' + checked + ' affiliate links: all have rel="nofollow sponsored".');
