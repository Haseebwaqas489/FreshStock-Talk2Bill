# FreshStock · Talk2Bill

Expiry tracking and voice billing for Pakistani kiryana shops. One web app that runs in a laptop browser and on Android phones (installable from Chrome).

- **Design:** Google Stitch "FreshStock – Kiryana Bazaar" (colours, fonts, spacing, components, layouts)
- **Logic:** FreshStock Talk2Bill (voice billing, barcode scan, FEFO stock, markdowns, alerts, receipts, reports, English / Urdu)

Phones get the Stitch mobile layout (top bar + 5-tab dock with the Talk2Bill mic in the middle). Laptops (1024px and wider) get the Stitch desktop layout (240px left rail, KPI cards, inventory table, two-pane Talk2Bill counter from 1280px).

---

## 1. Run it on your laptop (Windows, Mac or Linux)

1. Install **Node.js 20 LTS** or newer from https://nodejs.org (accept the defaults).
2. Unzip this folder, e.g. to `C:\freshstock`.
3. Open a terminal in that folder
   (Windows: open the folder in File Explorer, click the address bar, type `powershell`, press Enter).
4. Install once:
   ```
   npm install
   ```
5. Start it:
   ```
   npm run dev
   ```
6. Open **http://localhost:5173** in Chrome or Edge.

Voice (Talk2Bill) and the camera scanner work on `localhost`. The first time you tap the mic, allow microphone access.

Other commands:

| Command | What it does |
| --- | --- |
| `npm test` | runs the 21 billing / parser / pricing tests |
| `npm run build` | makes the production build in `dist/` |
| `npm run preview` | serves that build at http://localhost:4173 |

---

## 2. Use it on your Android phone

Chrome only allows the **microphone and camera on `https://` pages** (or `localhost`). So the best way is to put the app online once and open that link on the phone.

### Option A – GitHub Pages (recommended, free, permanent)

1. Push this folder to your GitHub repo (e.g. `freshstock-main`) on the `main` branch.
2. In the repo: **Settings → Pages → Source: GitHub Actions**.
3. Every push runs `.github/workflows/deploy.yml` (install → test → build → publish).
   Your link looks like `https://<your-username>.github.io/freshstock-main/`.
4. On the phone open that link in **Chrome**, then **⋮ menu → Add to Home screen / Install app**.
   It opens full screen with its own icon and keeps working without internet (except voice, which uses Google's speech service).

Netlify or Vercel also work: build command `npm run build`, publish folder `dist`.

### Option B – quick test over Wi-Fi (no upload)

1. Laptop and phone on the same Wi-Fi.
2. On the laptop: `npm run dev -- --host` (allow it through the Windows firewall if asked).
3. Find the laptop IP (`ipconfig` on Windows → IPv4 Address, e.g. `192.168.1.20`).
4. On the phone open `http://192.168.1.20:5173`.

Everything works this way **except mic and camera**, because the address is not https. To test those too, either:
- connect the phone by USB, enable USB debugging, run `adb reverse tcp:5173 tcp:5173` and open `http://localhost:5173` on the phone, or
- in phone Chrome open `chrome://flags`, enable **Insecure origins treated as secure**, add `http://192.168.1.20:5173`, relaunch.

### Voice tips (Android)
- Use **Chrome** (Samsung Internet and Firefox don't support the speech API).
- Keep the **Google app** updated; it provides speech recognition.
- For Urdu: Google app → Settings → Voice → Languages → add **Urdu (Pakistan)**, then pick **اردو** on the Talk2Bill screen.
- If the mic was blocked: Chrome → Settings → Site settings → Microphone → allow the site.

---

## 3. What's where

```
src/
  App.jsx              shell: left rail (laptop) / bottom dock (phone), hash routes
  index.css            Tailwind + small extras (print, Urdu line height, mic pulse)
  catImages.js         category pictures from the Stitch design (+ icon fallback)
  components/
    ui.jsx             Stitch components: header, rail, dock, buttons, chips, stamps, sheet, toast …
    Charts.jsx         expiry runway, saved vs written off, daily sales (Stitch SVG style)
    Receipt.jsx        thermal receipt, WhatsApp / print / save image
    Scanner.jsx        camera barcode scanner (falls back to a demo scan without a camera)
  screens/             Welcome, Home, Bill (Talk2Bill), Stock, Item, Add, Deals, Alerts,
                       Sale (receipt), Sales, Reports, Settings, Plans
  billing/             parser, product matching, FEFO pricing, analytics, speech hook (+ tests)
  store.jsx            all state, saved in the browser (localStorage)
  data.js, i18n.jsx    sample shop data, English / Urdu text
tailwind.config.js     theme copied from Stitch (colours, radii, spacing, type scale)
scripts/subset-icons.py  rebuilds the trimmed icon font after you use a new icon
```

### Notes
- **Data** lives in the browser on each device (no server). "Reset demo shop" in Settings restores the sample data.
- **Category photos** (Dairy, Bakery, Snacks, Packaged) load from the image links in the Stitch export and need internet; if one can't load, an icon tile is shown instead. The Beverages picture is bundled. To make all of them permanent, save the images into `src/assets/` and point `src/catImages.js` at them.
- **Icons** are Google Material Symbols, trimmed to the ~50 used here (58 KB instead of 4 MB). If you add `<Icon name="something" />`, run `pip install fonttools brotli` once and then `python scripts/subset-icons.py`.
- **Fonts** (Afacad Flux, Instrument Sans, Spline Sans Mono, Noto Nastaliq Urdu) are bundled, so nothing loads from Google Fonts.

Docs: [plan](docs/PLAN.md) · [Talk2Bill](docs/TALK2BILL.md) · [demo script](docs/DEMO-SCRIPT.md)
