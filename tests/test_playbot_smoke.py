"""The playtest bot (tools/playbot) plays the first days of a new game with no page errors and makes story progress."""
import os, sys, asyncio
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools', 'playbot'))
import playbot
rows, errs, log = asyncio.run(playbot.play(days=4))
assert not errs, errs
assert rows and rows[-1]['step1'] != 'Pick the plant', rows
assert max(r['dirty'] + r['clean'] for r in rows) > 40, rows
ui_rows, ui_errs, _ = asyncio.run(playbot.play(days=1, ui=True))
assert not ui_errs and 'ui' in ui_rows[0] and isinstance(ui_rows[0]['ui'], dict), ui_rows
print('playbot ok', [(r['d'], r['step1']) for r in rows])
