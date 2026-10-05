#!/usr/bin/env python3
"""Build the standalone, dependency-free HTML application."""
from pathlib import Path

root = Path(__file__).resolve().parent
shell = (root / 'src/shell.html').read_text(encoding='utf-8')
css = (root / 'src/styles.css').read_text(encoding='utf-8') + '\n' + (root / 'src/mobile.css').read_text(encoding='utf-8')
js = (root / 'src/app.js').read_text(encoding='utf-8').replace('/*__MOBILE__*/', (root / 'src/mobile.js').read_text(encoding='utf-8'))
assert '/*__STYLE__*/' in shell and '/*__SCRIPT__*/' in shell
assert '</script' not in js.lower(), 'Inline script must not contain a closing script tag'
(root / 'index.html').write_text(shell.replace('/*__STYLE__*/', css).replace('/*__SCRIPT__*/', js), encoding='utf-8')
print('Built:', root / 'index.html')
