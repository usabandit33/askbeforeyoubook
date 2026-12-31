import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import { satteri } from '@astrojs/markdown-satteri';

const affiliateHosts = new Set(['amzn.to', 'link.amazon']);

function isAffiliate(url) {
  const host = url.hostname.toLowerCase();
  if (affiliateHosts.has(host)) return true;
  return (host === 'www.amazon.com' || host === 'amazon.com') &&
    url.searchParams.get('tag') === 'askbeforeyoub-20';
}

const affiliateLinks = {
  name: 'affiliate-links',
  element: {
    filter: ['a'],
    visit(node, ctx) {
      const href = node.properties?.href;
      if (typeof href !== 'string') return;
      let affiliate;
      try {
        affiliate = isAffiliate(new URL(href, 'https://askbeforeyoubook.com'));
      } catch {
        return;
      }
      if (!affiliate) return;

      const existing = node.properties?.rel;
      const rel = Array.isArray(existing)
        ? [...existing]
        : typeof existing === 'string'
          ? existing.split(/\s+/).filter(Boolean)
          : [];
      for (const value of ['nofollow', 'sponsored']) {
        if (!rel.some(item => item.toLowerCase() === value)) rel.push(value);
      }
      ctx.setProperty(node, 'rel', rel);
    },
  },
};

export default defineConfig({
  site: 'https://askbeforeyoubook.com',
  trailingSlash: 'always',
  integrations: [sitemap(), mdx()],
  markdown: {
    processor: satteri({ hastPlugins: [affiliateLinks] }),
  },
});
