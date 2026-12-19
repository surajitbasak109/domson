# DOMSON - HTML to JSON (Pure JS, Web Component)

## Format rule (new)
- Indent is 4 spaces per level.
- If a tag has 2+ attributes, or the single-line tag would be > 80 chars, break it:
  <div
      class="..."
      style="..."
      data-scroll-devices="..."
  >
- Closing > goes on its own line at the tag indent, for consistency.
- Short tags like <meta charset="utf-8"> stay on one line.
- <title>text</title> stays on one line.

## Files
- index.html, index.css, converter.js, converter-element.js, app.js

## Run locally on Windows (PowerShell)
```
cd C:\Users\suraj\projects\DOMSON
python -m http.server 8000
```
Open http://localhost:8000
