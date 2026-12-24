/*
 * The contents of this file are subject to the Common Public Attribution License
 * Version 1.0 (the "License"); you may not use this file except in compliance with
 * the License. You may obtain a copy of the License at
 * https://github.com/WebWalker3D/Wacky-Wavey-Wild-Inflatable-Tube-Man/blob/main/LICENSE. The License is
 * based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been
 * added to cover use of software over a computer network and provide for limited
 * attribution for the Original Developer. In addition, Exhibit A has been modified
 * to be consistent with Exhibit B.
 *
 * Software distributed under the License is distributed on an "AS IS" basis,
 * WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the
 * specific language governing rights and limitations under the License.
 *
 * The Original Code is Wacky Wavey Wild Inflatable Tube Man.
 * The Initial Developer of the Original Code is Blaine Bouvier. All portions of the
 * code written by Blaine Bouvier are Copyright (c) 2026. All Rights Reserved.
 */
// Usage: node scripts/add-header.mjs [files...]
// Prepends the CPAL Exhibit A notice to source files that lack it (dev helper).
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const C = readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0] + '*/\n';
const PY = C.replace(/^\/\*\n/, '"""\n').replace(/ \*\/\n$/, '"""\n').replace(/^ \* ?/gm, '');
const HTML = C.replace(/^\/\*\n/, '<!--\n').replace(/ \*\/\n$/, '-->\n').replace(/^ \* ?/gm, '  ');

function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const files = process.argv.length > 2 ? process.argv.slice(2) : ['src', 'tests', 'scripts', 'tools'].flatMap((d) => { try { return walk(d); } catch { return []; } });
for (const f of files) {
  if (!/\.(ts|mjs|js|py|glsl)$/.test(f)) continue;
  const src = readFileSync(f, 'utf8');
  if (src.includes('The Original Code is Wacky Wavey Wild Inflatable Tube Man.')) continue;
  const hdr = f.endsWith('.py') ? PY : C;
  writeFileSync(f, hdr + src);
  console.log('header added:', f);
}
export { C as CPAL_HEADER, PY as CPAL_HEADER_PY, HTML as CPAL_HEADER_HTML };
