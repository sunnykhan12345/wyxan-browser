# The Small Web Browser — Complete Flow & QA Manual Testing Guide

## 1. Run, Seed, and Test Commands

### Prerequisites
- MongoDB running locally on `mongodb://127.0.0.1:27017/wyxan_browser` (configured in `backend/.env` with `PORT=5000`).
- Node.js (v20+ / v22+) with dependencies installed in `backend/` and `frontend/`.

### Seed the Database (Deterministic & Repeatable)
```powershell
npm --prefix backend run seed
```
Running this command multiple times upserts the exact same **5 people**, **10 sites**, and **29 visits** without creating duplicates. Sites published and visits made since are kept.

To put the database back to *exactly* the seeded web (e.g. right before recording the walkthrough):
```powershell
npm --prefix backend run seed:reset
```

### Start Backend API (`http://localhost:5000`)
```powershell
npm --prefix backend start
# or watch mode:
npm --prefix backend run dev
```

### Start Frontend App (`http://localhost:3000`)
```powershell
npm --prefix frontend run dev
```

### Run Automated Checks
```powershell
# Backend unit + live Express/MongoDB API tests
npm --prefix backend test

# Frontend: frame-script CSP hash check, lint & production build verification
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run build
```

---

## 2. Complete System Flow

### A. Domain & API Architecture
- **People (`User`)**: `GET /users` returns the 5 seeded people (`Avery Moss`, `Iris Vale`, `June Bell`, `Noah Wren`, `Theo Lark`). There is no login/auth; picking a name from **Browsing as** scopes navigation state and visit history to that person.
- **Sites (`Site`)**:
  - `GET /sites/resolve?address=<addr>` normalizes the address (`trim`, `lowercase`, strips `http(s)://` and trailing `/`), validates domain format (rejecting paths like `tidepool.zz/page` with `400`), and returns `200` with the site or `404` (`Nowhere`).
  - `POST /sites` validates `{ address, title, author, html }`, sanitizes HTML with `sanitizeSiteHtml`, computes `strippedText` (including title + prose + link labels) for search indexing, and persists the site (`201`, or `409` if address already exists).
- **Search (`GET /search?q=<query>`)**: Runs a MongoDB `$text` search on `Site.strippedText` (full page body prose + titles + link text, not just titles), sorted by `textScore`, returning matching sites with centered prose snippets.
- **Visits & History (`POST /visits`, `GET /history?userId=<id>`)**:
  - Every arrival at a valid domain address records a `Visit` (`userId`, `address`, `at`, `via` in `['typed', 'link', 'back', 'forward', 'history', 'search']`, and `found: boolean`).
  - `GET /history?userId=<id>` returns that person's visits newest-first, enriched with the site title (or address when `found: false`).

### B. Browser Lifecycle & Navigation State Machine
1. **Typed / Selected**: User enters an address in the toolbar (`via: 'typed'`), clicks a featured card or in-page link (`via: 'link'`), clicks a search result (`via: 'search'`), or jumps from History (`via: 'history'`).
2. **Loading**: `page.js` shows an explicit loading state (`Loading <address>...`) while resolving `GET /sites/resolve`.
3. **Shown**: On `200`, the site renders in `PageFrame` inside an isolated `<iframe>`, the address bar updates, and `POST /visits` records the visit (`found: true`).
4. **Nowhere (404)**: On `404` (or invalid domain syntax), `NowhereView` renders *"This site can't be reached"* with shortcuts to return home or publish at that address. Valid non-existent addresses (e.g. `unmade-island.zz`) still record a `Visit` with `found: false`.
5. **In History**: `HistoryPanel` (left sidebar) and `FullHistoryView` (`View all history` / `history.zz`) immediately reflect the newly recorded visit for the active person.

### C. Back, Forward, Loss of Forward, and Restore on Return
- Each person maintains an independent navigation stack `{ stack, cursor }` in React state and `sessionStorage` (`wyxan_nav_state_<userId>`).
- Each stack entry snapshots:
  - `home` (`scrollY`)
  - `search` (`query`, `results`, `scrollY`)
  - `site` (`address`, `site` snapshot, `addressInput`, `scrollY`)
  - `nowhere` (`address`, `reason`, `canPublish`, `addressInput`, `scrollY`)
  - `history` (`scrollY`)
- **Back (`cursor > 0`)**: Saves current `window.scrollY` on the current entry, decrements `cursor`, restores the exact entry (`site` snapshot or `search` results + `query` + `addressInput` + `scrollY`), and logs a `via: 'back'` visit if returning to a `site` or `nowhere` address.
- **Forward (`cursor < stack.length - 1`)**: Saves current `scrollY`, increments `cursor`, restores the entry, and logs `via: 'forward'`.
- **Loss of Forward**: Any new navigation while `cursor < stack.length - 1` slices `stack.slice(0, cursor + 1)` before pushing the new entry, discarding the forward branch.
- **In-page link clicks (no reload)**: The one script allowed inside the frame (`frontend/src/lib/frame-script.js`) turns a click on a small-web link into `postMessage({ type: 'wyxan:navigate', address })`. `PageFrame` accepts it only from its own frame (`event.source === iframe.contentWindow`), re-validates the address like address-bar input, and calls `navigateToAddress(address, 'link')`, so the trail stays in the same `{ stack, cursor }` with no page reload.
- **Restore on return inside a site page**: A site page scrolls inside its frame, which the app cannot read (opaque origin). The frame script reports `wyxan:scroll` positions; the app saves the last one onto the stack entry when leaving it, and on Back/Forward sends `wyxan:restore` once the frame says `wyxan:ready`. So a page gone back to is scrolled where it was left.
- **Deep links / reload**: `/?address=<addr>&via=<via>` still works: on load `page.js` restores `selectedUser` and `{ stack, cursor }` from `sessionStorage`, consumes the query, clears it with `window.history.replaceState`, and pushes that page onto the user's stack.

### D. Containing Untrusted HTML (Security Model & Trade-offs)
Two-layer defense:
1. **Server Sanitization (`backend/src/common/sanitize-html.js`)**:
   - Allowlists structural/text tags (`SAFE_TAGS`: `a, blockquote, br, code, dd, div, dl, dt, em, figcaption, figure, h1..h6, hr, li, main, ol, p, pre, section, span, strong, ul`).
   - Strips `<script>`, `<style>`, `<iframe>`, `<img>`, `<svg>`, `<form>`, `<input>`, `<meta>`, inline `style`, `on*` event attributes, and `javascript:`/`data:` URLs (`allowedSchemes: []`, `allowProtocolRelative: false`).
   - Rewrites `<a href="...">`: valid small-web addresses become `<a href="/?address=<addr>&via=link" target="_top" rel="noopener noreferrer" data-address="<addr>">`; invalid/malicious hrefs (e.g. `javascript:alert(1)`) become `<span>`.
2. **Client Isolation (`frontend/src/components/PageFrame.js`)**:
   - Renders inside `<iframe sandbox="allow-scripts" srcDoc={...}>` — that is the **only** sandbox flag.
   - `allow-same-origin` is **omitted** (opaque `null` origin: no access to the app's DOM, `sessionStorage`, cookies, or a same-origin API), and `allow-top-navigation*`, `allow-forms`, `allow-popups` are **omitted** (the page cannot navigate the app away, submit forms, or open windows).
   - Injects `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-…'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">`. `script-src` names only the hash of our own frame script (`FRAME_SCRIPT_HASH`), so any author `<script>` or `on*=` handler is refused by the browser even if it got past the sanitizer, and nothing can be loaded from anywhere.
   - The parent trusts frame messages only from that frame's `contentWindow` and re-validates every address it is asked to open.
   - Verified in Chrome with the sanitizer deliberately bypassed (raw `<script>`, `onclick`, `onerror`, `javascript:` link, `target="_top"` link, form, forged `postMessage`): no script ran, the app was not navigated, origin was `null`.
- **Trade-off / Cost**: Site authors can write rich semantic HTML prose and inter-site links, but cannot use custom CSS, `<style>` tags, inline `style="..."`, images, forms, or client-side JavaScript. Allowing one known script into the frame (by hash) is the price of in-place link following and scroll restore; the alternative (no scripts at all) means every link click reloads the whole app and Back cannot restore a page's scroll position.

---

## 3. Seeded Web Map (Reference for QA & Walkthrough)

### People
1. `Avery Moss` — 12 seeded visits (has visited all 10 sites + 1 repeat + 1 broken link `unmade-island.zz`)
2. `Iris Vale` — 4 seeded visits (ends on broken link `closed-archive.zz`)
3. `June Bell` — 3 seeded visits (includes `search` and `history` sources)
4. `Noah Wren` — 7 seeded visits (long trail + `forward` visit)
5. `Theo Lark` — 3 seeded visits (`tidepool.zz` -> `lantern.zz` -> `tidepool.zz`)

### Sites (10) & Broken Links (3)
- `tidepool.zz` (*Mara Fen*) -> `lantern.zz`, `reedbank.zz`, `unmade-island.zz` *(404)*
- `lantern.zz` (*Oren Bell*) -> `tidepool.zz`, `weatherdesk.zz`
- `reedbank.zz` (*Mara Fen*) -> `maproom.zz`, `weatherdesk.zz`
- `weatherdesk.zz` (*Oren Bell*) -> `reedbank.zz`, `windowseat.zz`
- `maproom.zz` (*Mara Fen*) -> `teahouse.zz`, `papertrail.zz`
- `teahouse.zz` (*Oren Bell*) -> `quietroom.zz`, `tidepool.zz`
- `quietroom.zz` (*Mara Fen*) -> `papertrail.zz`, `closed-archive.zz` *(404)*
- `windowseat.zz` (*Oren Bell*) -> `nightgarden.zz`, `weatherdesk.zz`
- `papertrail.zz` (*Mara Fen*) -> `lantern.zz`, `windowseat.zz`
- `nightgarden.zz` (*Oren Bell*) -> `tidepool.zz`, `quietroom.zz`, `missing-observatory.zz` *(404)*

---

## 4. QA Manual Testing Checklist

Open **`http://localhost:3000`** in a clean browser tab (or incognito/fresh session) before starting.

### Test 1: People Selector & Per-Person History Isolation
1. **Verify initial load**: Page loads cleanly with no console/API errors. **Browsing as** defaults to `Avery Moss`, and the **History** sidebar shows 12 seeded visits (`unmade-island.zz` at top with `404` badge).
2. **Switch person**: Open **Browsing as** dropdown and select `Theo Lark`.
   - **Expected**: History sidebar updates immediately to Theo Lark's 3 seeded visits (`tidepool.zz` via `history`, `lantern.zz` via `link`, `tidepool.zz` via `typed`).

### Test 2: Address Bar Normalization & Browse
1. In the address bar, type `HTTPS://TIDEPOOL.ZZ///` and click **Go**.
   - **Expected**: Normalizes to `tidepool.zz`, briefly shows loading indicator, renders **The Tidepool Notebook** inside the sandboxed frame, and logs a new `typed` visit at the top of Theo Lark's History.
2. Type an invalid path `tidepool.zz/extra` and click **Go**.
   - **Expected**: Shows `NowhereView` with format guidance (`Enter a valid small-web address like tidepool.zz (no spaces or paths).`).

### Test 3: 4-Deep Trail via In-Page Links
1. Go to `tidepool.zz`. Verify **Back** is enabled if coming from Home/Nowhere, and **Forward** is disabled.
2. Click **"Read about the shore lanterns"** inside the page (`lantern.zz`).
3. On `lantern.zz`, click **"Check the weather desk"** (`weatherdesk.zz`).
4. On `weatherdesk.zz`, click **"Look out from the window seat"** (`windowseat.zz`).
5. On `windowseat.zz`, click **"Visit the night garden"** (`nightgarden.zz`).
   - **Expected**: Each click navigates cleanly, updates the address bar, renders the target site inside the sandboxed iframe, keeps `Theo Lark` selected in **Browsing as**, and adds each step as `link` in History.

### Test 4: Back, Forward, Restore on Return, & Loss of Forward
1. From `nightgarden.zz` (at the end of Test 3), click **Back** twice.
   - **Expected**: Returns to `windowseat.zz`, then `weatherdesk.zz`. **Forward** button becomes enabled. History records `back` visits.
2. Click **Forward** once.
   - **Expected**: Returns to `windowseat.zz` (the exact page left). History records a `forward` visit. **Forward** stays enabled because `nightgarden.zz` is still ahead.
3. While on `windowseat.zz` with **Forward** enabled, type `teahouse.zz` in the address bar and click **Go**.
   - **Expected**: `teahouse.zz` loads, **Forward** becomes **disabled** (forward stack truncated/lost), and **Back** still returns to `windowseat.zz`.

### Test 5: Broken Link / Nowhere (404)
1. Navigate to `tidepool.zz` and click **"Look for the unmade island"** (`unmade-island.zz`).
   - **Expected**: Displays *"This site can't be reached — There is no small-web site at unmade-island.zz."* with **Back to Small Web Home** and **Publish unmade-island.zz** buttons.
2. Check the History sidebar.
   - **Expected**: `unmade-island.zz` appears at the top with a `404` indicator. Clicking **Back** restores `tidepool.zz`.

### Test 6: Full-Text Content Search & Return to Results
1. Click the **Home** icon (or **Back to Small Web Home**).
2. In the search bar, type `kettle` (a word in the body prose of `teahouse.zz`, NOT in its title) and click **Search**.
   - **Expected**: Displays **Search Results for "kettle"** showing **The Teahouse by the Path** (`teahouse.zz`) with a prose snippet containing `kettle`.
3. Click the `teahouse.zz` result card.
   - **Expected**: Opens `teahouse.zz` and records a `search` visit in History.
4. Click the toolbar **Back** button.
   - **Expected**: Restores the exact **Search Results for "kettle"** view (query + results + scroll position) with **Forward** enabled to go back to `teahouse.zz`.

### Test 7: Scrollable History & Jumping
1. Switch **Browsing as** back to `Avery Moss` (who has 12+ visits) and verify the History sidebar scrolls smoothly.
2. Click **View all history** at the bottom of the sidebar (`history.zz`).
   - **Expected**: Opens the full chronological view grouped by date, showing titles, addresses, `via` source pills, `Not found` pills on 404s, and timestamps.
3. Click any item (e.g. `papertrail.zz`) in the full history or sidebar.
   - **Expected**: Jumps to `papertrail.zz` and records a `history` visit.

### Test 8: Publish a Site, Duplicate Guard, & XSS Containment
1. Click **Publish a Site**.
2. Try submitting an existing address (`tidepool.zz`).
   - **Expected**: Shows inline error `"That address is already in use."` (`409`).
3. Enter a new address (e.g. `harbor.zz`), title `Harbor Almanac`, and malicious + valid HTML:
   ```html
   <main>
     <h1 onclick="alert('xss-attr')">Harbor Almanac</h1>
     <script>alert('xss-script')</script>
     <style>body { display: none; }</style>
     <img src="x" onerror="alert('xss-img')">
     <p>Unique prose keyword seawatching lives inside this harbor log.</p>
     <p><a href="tidepool.zz">Walk to Tidepool</a></p>
     <p><a href="javascript:alert('xss-href')">Unsafe Link</a></p>
   </main>
   ```
4. Click **Publish Site**.
   - **Expected**: Confirmation card displays `"Harbor Almanac is live."` with **Visit harbor.zz**.
5. Click **Visit harbor.zz**.
   - **Expected**:
     - No `alert()` fires, no script executes, page is NOT hidden by `<style>`, `<img onerror>` is gone, and `Unsafe Link` renders as plain non-clickable `<span>` text.
     - `Walk to Tidepool` works as a clickable link to `tidepool.zz`.
6. Go Home and search for `seawatching`.
   - **Expected**: `harbor.zz` appears in Search Results immediately!

### Test 9: Repeatable Seed Verification
1. Run `npm --prefix backend run seed` twice in a row.
   - **Expected**: Both runs output `Seeded 5 people, 10 sites, and 29 visits.` without duplicating records in MongoDB.

---

## 5. Suggested 4–5 Minute Narrated Walkthrough Script
1. **Intro & Model (0:00–0:45)**: Show the browser UI, explain the 3 MongoDB collections (`User`, `Site`, `Visit`) and why identity is a simple person picker.
2. **4-Deep Trail & Back/Forward (0:45–2:00)**: Pick a person, go to `tidepool.zz`, click 4 links deep, click **Back** twice, **Forward** once (explain state restoration & `sessionStorage` + `stack/cursor`), then navigate to a new address to show **Forward** is lost.
3. **Broken Link / Nowhere (2:00–2:30)**: Visit `unmade-island.zz` from `tidepool.zz`, show the 404 view and the `404` entry in History.
4. **Search & Return to Results (2:30–3:15)**: Search for `kettle` (body prose match), open `teahouse.zz`, click **Back** to return directly to search results.
5. **Publish & HTML Containment (3:15–4:30)**: Publish a new site with `<script>`, `onerror`, `javascript:` link, and a valid `<a href="tidepool.zz">` link; show the sanitized output, `<iframe sandbox="allow-top-navigation-by-user-activation">` + CSP isolation, and explain the styling/JS trade-offs.
