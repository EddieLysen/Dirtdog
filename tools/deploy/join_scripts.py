"""Join the game's scripts into one file for the deployed site.

    python3 tools/deploy/join_scripts.py <site_dir>

Run by .github/workflows/deploy-pages.yml on the staged copy of the site
(never on the repo itself: the repo keeps running straight from disk with
one <script> tag per file). It reads the <script src="js/..."> tags in
<site_dir>/index.html in order, writes their contents into
<site_dir>/js/game.js and swaps those tags for one tag that loads it, so a
player downloads one script instead of more than a hundred.

- Classic scripts share one global scope, so joining them keeps every
  global name. Each file is strict ('use strict' on its first line); the
  joined file says it once at the top.
- The leading files that are not strict (js/core/cloud.js) keep their own
  tags, ahead of game.js, so they stay non-strict.
- The original js/ files stay in the site (the dev tools are loaded from
  there, and nothing else links them).
- Fails, without changing anything, if a linked file is missing, a file
  after the first strict one is not strict, or js/game.js already exists.
"""
import os
import re
import sys

STRICT = "'use strict';"
OUT = 'js/game.js'
TAG = re.compile(r'^[ \t]*<script src="(js/[^"?]+\.js)"></script>[ \t]*\r?\n', re.M)


def fail(msg):
    sys.exit('join_scripts: ' + msg)


def main(site):
    index = os.path.join(site, 'index.html')
    html = open(index, encoding='utf-8').read()
    tags = list(TAG.finditer(html))
    if not tags:
        fail('no <script src="js/..."> tags in ' + index)
    if os.path.exists(os.path.join(site, OUT)):
        fail(OUT + ' already exists')
    keep, parts = [], []
    for m in tags:
        src = m.group(1)
        path = os.path.join(site, src)
        if not os.path.isfile(path):
            fail('index.html links ' + src + ', which is missing')
        text = open(path, encoding='utf-8').read()
        first, _, rest = text.partition('\n')
        if first.strip() != STRICT:
            if parts:
                fail(src + " doesn't start with " + STRICT + ' (only the first, non-strict files can be left out)')
            keep.append(m)
            continue
        parts.append('// ---- ' + src + ' ----\n' + rest + '\n;\n')
    if not parts:
        fail('no strict scripts to join')
    joined = [m for m in tags if m not in keep]
    with open(os.path.join(site, OUT), 'w', encoding='utf-8', newline='\n') as f:
        f.write(STRICT + '\n// Joined at deploy time by tools/deploy/join_scripts.py. Edit the files named below, not this one.\n')
        f.write(''.join(parts))
    # one tag where the first joined file was, none for the rest
    first = joined[0]
    out, pos = [], 0
    for m in joined:
        out.append(html[pos:m.start()])
        if m is first:
            indent = m.group(0)[: len(m.group(0)) - len(m.group(0).lstrip())]
            out.append(indent + '<script src="' + OUT + '"></script>\n')
        pos = m.end()
    out.append(html[pos:])
    with open(index, 'w', encoding='utf-8', newline='') as f:
        f.write(''.join(out))
    print('join_scripts: %d scripts -> %s (%d kept apart)' % (len(joined), OUT, len(keep)))


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
