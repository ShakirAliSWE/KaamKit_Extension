# KaamKit

Chrome extension workbench for everyday web tasks: screenshots, color picking, cookie editing, and JSON formatting.

## Features

- **Screenshot** — visible viewport, drag-to-select area, or full-page stitch
- **Color** — EyeDropper pick with HEX / RGB / HSL copy and recent colors
- **Cookies** — list, add, edit, and delete cookies for the active tab
- **JSON** — format, minify, validate, and copy

## Load in Chrome

1. Install dependencies and build:

```bash
npm install
npm run icons
npm run build
```

2. Open `chrome://extensions`
3. Enable **Developer mode**
4. Click **Load unpacked**
5. Select the `dist` folder in this project

For development with live reload:

```bash
npm run icons
npm run dev
```

Then load the `dist` folder the same way (CRXJS writes into `dist` during `dev`).

## Permissions

KaamKit requests `activeTab`, `scripting`, `cookies`, `downloads`, `storage`, `tabs`, and host access so it can capture pages and edit cookies on the sites you visit. All processing stays on your machine.
