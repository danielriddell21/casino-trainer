// Lets the tests reach inside the app. In the test build only, every name at the top of a .ts file can also be read and changed from the page,
// as it could when the app was plain scripts: render(), app.WALLET or just WALLET, rnd = () => 0.
import type { Plugin } from 'vite';

// these keep their names to themselves: they use ones the rest of the app has too
const PRIVATE = /\/(career\/[^/]+|arcade\/.+|friends|music)\.ts$/;

export function forTests(): Plugin {
  return {
    name: 'for-tests',
    enforce: 'post',
    transform(code, id) {
      if (!/\/((apps|packages)\/.*\.ts|rules\.js)$/.test(id) || PRIVATE.test(id)) return null;
      const names: [string, boolean][] = [];
      for (const s of (this.parse(code) as any).body) {
        const d = s.type === 'ExportNamedDeclaration' ? s.declaration : s;
        if (d?.type === 'FunctionDeclaration' || d?.type === 'ClassDeclaration') names.push([d.id.name, true]);
        if (d?.type === 'VariableDeclaration') for (const v of d.declarations) if (v.id.type === 'Identifier') names.push([v.id.name, d.kind !== 'const']);
      }
      const shared = id.endsWith('state.svelte.ts') ? '\nfor (const k of Object.keys(Object.getOwnPropertyDescriptors(app)).concat(Object.keys(Object.getOwnPropertyDescriptors(State.prototype)))) if (k !== "constructor") Object.defineProperty(globalThis, k, {configurable: true, get: () => app[k], set: v => { app[k] = v; }});'
        : '';
      const rules = id.endsWith('/rules.js') ? `\nglobalThis.Rules = {${names.map(n => n[0]).join(', ')}};` : '';
      const open = names.map(([n, set]) => {
        const change = set ? `${n} = v` : `throw new TypeError('${n} is a const')`;
        return `Object.defineProperty(globalThis, '${n}', {configurable: true, get: () => ${n}, set: v => { ${change}; }});`;
      });
      return {
        code: code + '\n' + open.join('') + shared + rules,
        map: null,
      };
    },
  };
}
