import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import { satteri } from '@astrojs/markdown-satteri';

const affiliateHosts = new Set(['amzn.to', 'link.amazon']);

const affiliateLinks = {
  name: 'affiliate-links',
  element: {
    filter: ['a'],
    visit(node, ctx) {
      const href = node.properties?.href;
      if (typeof href !== 'string') return;
      let host;
      try {
        host = new URL(href, 'https://askbeforeyoubook.com').hostname.toLowerCase();
      } catch {
        return;
      }
      if (!affiliateHosts.has(host)) return;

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
