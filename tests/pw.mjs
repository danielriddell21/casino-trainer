// Playwright for every test: the installed one, or the shared copy in the tools folder
import {createRequire} from 'node:module';
const here = createRequire(import.meta.url), tools = createRequire('/opt/node-tools/');
let pw;
try { pw = here('playwright'); } catch { pw = tools('playwright'); }
export default pw;
