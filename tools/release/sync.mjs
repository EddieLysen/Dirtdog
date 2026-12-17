#!/usr/bin/env node
// Turns CHANGELOG.md into the patch notes players see. No dependencies.
//
//   node tools/release/sync.mjs                 write js/data/patch-notes.js and patch-notes/index.html
//   node tools/release/sync.mjs --check         fail if those files are out of date (used by the tests)
//   node tools/release/sync.mjs --notes 0.2.0   print one version's notes as Markdown (for the GitHub release)
//
// `npm run version` runs this right after `changeset version`, which bumps package.json
// and writes the new CHANGELOG.md entry. This script also stamps today's date on any
// new version heading, since Changesets leaves dates out.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
// Ignore CRLF line endings (git on Windows checks files out that way), so the check matches on every OS.
const read = (p) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const args = process.argv.slice(2);
const CHECK = args.includes('--check');

const version = JSON.parse(read('package.json')).version;
let changelog = read('CHANGELOG.md');

// Player-facing names for Changesets' section headings.
const SECTION_NAMES = { 'Major Changes': 'Big changes', 'Minor Changes': 'New', 'Patch Changes': 'Fixes and tweaks' };
const HEAD = /^## (\d+\.\d+\.\d+(?:-[\w.]+)?)(?: - (\d{4}-\d{2}-\d{2}))?\s*$/;

if (!CHECK && !args.includes('--notes')) {
  const today = new Date().toISOString().slice(0, 10);
  const stamped = changelog.replace(/^## (\d+\.\d+\.\d+(?:-[\w.]+)?)[ \t]*$/gm, `## $1 - ${today}`);
  if (stamped !== changelog) writeFileSync(join(ROOT, 'CHANGELOG.md'), (changelog = stamped));
}

// ---- parse ----
function parse(md) {
  const out = [];
  let rel = null,
    sec = null,
    item = null;
  for (const line of md.split('\n')) {
    const h = line.match(HEAD);
    if (h) {
      out.push((rel = { version: h[1], date: h[2] || '', sections: [] }));
      sec = item = null;
      continue;
    }
    if (!rel) continue;
    const s = line.match(/^### (.+?)\s*$/);
    if (s) {
      rel.sections.push((sec = { title: SECTION_NAMES[s[1]] || s[1], items: [] }));
      item = null;
      continue;
    }
    const li = line.match(/^- (.*)$/);
    if (li) {
      if (!sec) rel.sections.push((sec = { title: '', items: [] }));
      sec.items.push((item = { md: li[1] }));
      continue;
    }
    if (item && /^\s+\S/.test(line)) item.md += '\n' + line.trim(); // continuation of a multi-line note
    else if (!line.trim()) item = null;
  }
  return out;
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Just enough Markdown for patch notes: **bold**, *italic*, `code`, [links](https://…) and line breaks.
function inline(md) {
  return esc(md)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>');
}

const releases = parse(changelog);
if (!releases.length) throw new Error('CHANGELOG.md has no "## x.y.z" entries');

if (args.includes('--notes')) {
  const want = args[args.indexOf('--notes') + 1] || version;
  const r = releases.find((x) => x.version === want);
  if (!r) {
    console.error(`No CHANGELOG.md entry for ${want}`);
    process.exit(1);
  }
  const md = r.sections
    .map((s) => (s.title ? `### ${s.title}\n\n` : '') + s.items.map((i) => '- ' + i.md.replace(/\n/g, '\n  ')).join('\n'))
    .join('\n\n');
  process.stdout.write(md + '\n');
  process.exit(0);
}

// ---- js/data/patch-notes.js (read by the game) ----
const data = releases.map((r) => ({
  v: r.version,
  date: r.date,
  sections: r.sections.map((s) => ({ t: s.title, items: s.items.map((i) => inline(i.md)) })),
}));
const js = `'use strict';
// Generated from CHANGELOG.md by tools/release/sync.mjs. Don't edit by hand:
// add a changeset (npx changeset) and the release workflow rebuilds this file.
const GAME_VERSION = ${JSON.stringify(version)};
// The deploy replaces __BUILD__ with the commit it published.
const GAME_BUILD = '__BUILD__'.startsWith('__') ? 'local' : '__BUILD__';
const PATCH_NOTES = ${JSON.stringify(data, null, 1)};
`;

// ---- patch-notes/index.html (a page of its own, at /patch-notes/) ----
const fmtDate = (d) =>
  d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }) : '';
const releaseHTML = (r) => `<section id="v${esc(r.v)}">
<h2>${esc(r.v)}${r.date ? ` <small>${fmtDate(r.date)}</small>` : ''}</h2>
${r.sections.map((s) => `${s.t ? `<h3>${esc(s.t)}</h3>\n` : ''}<ul>\n${s.items.map((i) => `<li>${i}</li>`).join('\n')}\n</ul>`).join('\n')}
</section>`;
const page = `<!DOCTYPE html>
<!-- Generated from CHANGELOG.md by tools/release/sync.mjs. Don't edit by hand. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Dirtdogs patch notes</title>
<style>
html{background:#0b0712}
body{margin:0;min-height:100vh;background:radial-gradient(circle at 50% 0,#4a2a48,#0b0712 60%) fixed;color:#f3e2c0;font:17px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:720px;margin:0 auto;padding:28px 20px 60px}
h1{font-size:44px;margin:0;color:#ffd77a;letter-spacing:2px;text-shadow:0 3px 0 #b5601c,0 6px 0 #4a2812,0 0 22px #ff4fd8aa}
.tag{margin:6px 0 26px;color:#ff8fd8;font-weight:800;text-transform:uppercase;letter-spacing:3px;font-size:13px}
nav a{color:#5ac8d8;margin-right:16px;font-weight:700}
section{background:#1c1024cc;border:2px solid #4a2a48;border-radius:10px;padding:6px 20px 14px;margin:18px 0}
h2{color:#ffd77a;margin:12px 0 4px;font-size:26px}
h2 small{color:#c9a8d8;font-size:15px;font-weight:600;margin-left:8px}
h3{color:#ff8fd8;font-size:14px;text-transform:uppercase;letter-spacing:2px;margin:14px 0 4px}
ul{margin:4px 0;padding-left:22px}li{margin:4px 0}
a{color:#5ac8d8}code{background:#0006;padding:1px 5px;border-radius:4px}
</style>
</head>
<body><main>
<h1>DIRTDOGS</h1>
<p class="tag">Patch notes · now on v${esc(version)}</p>
<nav><a href="../">Play</a><a href="../wiki/">Wiki</a></nav>
${data.map(releaseHTML).join('\n')}
</main></body>
</html>
`;

const files = { 'js/data/patch-notes.js': js, 'patch-notes/index.html': page };
if (CHECK) {
  const stale = Object.keys(files).filter((p) => {
    try {
      return read(p) !== files[p];
    } catch {
      return true;
    }
  });
  if (releases[0].version !== version) stale.push(`CHANGELOG.md (newest entry is ${releases[0].version}, package.json says ${version})`);
  if (stale.length) {
    console.error('Out of date: ' + stale.join(', ') + '\nRun: node tools/release/sync.mjs');
    process.exit(1);
  }
  console.log(`patch notes up to date (v${version})`);
} else {
  for (const [p, body] of Object.entries(files)) {
    mkdirSync(dirname(join(ROOT, p)), { recursive: true });
    writeFileSync(join(ROOT, p), body);
  }
  console.log(`v${version}: wrote ${Object.keys(files).join(', ')}`);
}
