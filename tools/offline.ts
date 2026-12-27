// Lists in the page every file it only loads later, so the service worker (public/sw.js) can keep the whole app on the phone.
import type { Plugin } from 'vite';

export function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        const later = Object.keys(bundle ?? {}).filter(f => /\.(js|css)$/.test(f) && !html.includes(f));
        return [{ tag: 'meta', attrs: { name: 'later', content: later.join(' ') }, injectTo: 'head' }];
      },
    },
  };
}
