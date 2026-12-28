// Playwright for every test: the installed one, or the shared copy in the tools folder
import {createRequire} from 'node:module';
const here = createRequire(import.meta.url), tools = createRequire('/opt/node-tools/');
const installed = () => { try { return here('playwright'); } catch { return tools('playwright'); } };
// Set by coverage.mjs only: note down which code each page runs
const pw = process.env.COVER ? (await import('./cover.mjs')).watch(installed(), process.env.COVER) : installed();
export default pw;
