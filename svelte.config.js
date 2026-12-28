import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import MagicString from 'magic-string';
import { parse } from 'svelte/compiler';

/* A line break between two tags means nothing here, as in JSX: buttons and labels sit exactly where the CSS puts them however the markup is laid out.
   A space that should show is written on the line, or as {' '} */
const lineBreaks = {
  name: 'line-breaks',
  markup({ content, filename }) {
    const out = new MagicString(content);
    const walk = node => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) return node.forEach(walk);
      if (node.type === 'Fragment') for (const n of node.nodes) if (n.type === 'Text') {
        const text = content.slice(n.start, n.end), head = /^\s*\n\s*/.exec(text)?.[0].length ?? 0, end = text.slice(text.trimEnd().length);
        const tail = head < text.length && end.includes('\n') ? end.length : 0;
        if (head) out.remove(n.start, n.start + head);
        if (tail) out.remove(n.end - tail, n.end);
      }
      for (const key in node) if (key !== 'metadata') walk(node[key]);
    };
    walk(parse(content, { filename, modern: true }).fragment);
    return { code: out.toString(), map: out.generateMap({ source: filename, hires: true }) };
  },
};

export default { preprocess: [lineBreaks, vitePreprocess()] };
