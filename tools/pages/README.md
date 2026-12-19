# Standalone pages

The wiki (`wiki/index.html`) and the patch notes (`patch-notes/index.html`) are single files that players
open outside the game. They share one header and one stylesheet so they look like the game's default
"neon noir" theme:

- `site.css`: color and font values copied from the game's theme, the header, the type scale and the card.
- `header.html`: the game name and the Play, Wiki and Patch notes links. The links are relative (`../`), so
  they work on the live site, on staging under `/dev/` and from disk.

Both generators inline these two files, so after changing either one, regenerate both pages:

```
python tools/wiki/export_data.py && python tools/wiki/gen.py   # the wiki (first command needs Chromium)
node tools/release/sync.mjs                                    # the patch notes
```

`tests/test_site_pages.py` checks both pages at desktop and phone sizes.
