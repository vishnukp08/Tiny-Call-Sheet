# Tiny Call Sheet

A fast, mobile-first call sheet generator for film and video shoots. Built with React, Vite, and Tailwind CSS.

## Features
- **Shoot Day Header:** Set production title, shoot date, location, and general crew call time.
- **Chronological Schedule & Cast:** Add scenes and cast calls; items automatically sort in time order.
- **Smart Paste Helper:** Paste raw scene notes or schedule text and automatically parse scene numbers, times, and descriptions.
- **Zero Sign-In & Shareable Links:** Saves automatically in `localStorage` and generates self-contained `#data=...` URLs for instant sharing.
- **Print / PDF Ready:** Dedicated `@media print` styles for clean on-set paper call sheets.
- **Built-in Unit Tests:** Run automated tests on time parsing, chronological sorting, and Smart Paste directly in the UI.

## Getting Started in VS Code

1. Open the `tiny-call-sheet` folder in VS Code.
2. Open the integrated terminal (`Ctrl + ~` or `Cmd + ~`) and install dependencies:
   ```bash
   npm install
   ```
3. Start the local dev server:
   ```bash
   npm run dev
   ```
4. Open the local URL shown in the terminal (usually `http://localhost:5173`).

## Deploy to Vercel / Netlify
- **Build command:** `npm run build`
- **Output directory:** `dist`
