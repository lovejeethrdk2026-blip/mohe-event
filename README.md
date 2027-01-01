# Mohe Events — Website, Admin App & Backend

```
mohe-event/
├── frontend/   Public website (React + Vite)            → http://localhost:5173
├── admin/      Admin app, separate from the website      → http://localhost:5174
└── backend/    Node + Express API: images, text, lists     → http://localhost:3030
```

The three are independent apps. The website and the admin app never import
each other's code; both talk only to the backend.

- **frontend/** asks the backend for its images, text and contact details on
  every visit. If the backend can't be reached it falls back to the built-in
  copies in `frontend/src/data/content.js`, so it never shows up empty. It
  contains no admin code.
- **admin/** is a password-protected app for the owner:
  - **Gallery** — upload photos (drag & drop, up to 20 at once) or add them by
    link, edit descriptions, mark tall tiles, reorder by dragging or arrows,
    replace and delete photos.
  - **Site Images** — replace the hero background, About photo and testimonials
    background (upload or link), edit descriptions, or reset to the originals.
  - **Text & Captions** — every heading and caption on the site (brand name,
    tagline, browser-tab title and Google description, hero, About, section
    headings), plus the lists: stats, services, "why choose us" reasons,
    process steps and testimonials. Add, edit, reorder, delete, or reset to the
    original text.
  - **Contact & Social** — phone, email, address, opening hours, Google Map
    (paste the embed code from Google Maps), the contact form's wording, and
    social links (Instagram, Facebook, YouTube, WhatsApp, LinkedIn, X,
    Pinterest, website). A link with no address is hidden on the site.
- **backend/** stores everything and serves uploaded photos. Uploads go to
  **Google Drive** if it is connected in the admin Storage tab, otherwise to
  **MongoDB** when `MONGODB_URI` is set, otherwise to the server's disk.

## Run locally

Needs Node.js 22.9 or newer. Use three terminals.

1. Backend (first time: install and create `.env` with a random admin password):

   ```bash
   cd backend
   npm install
   npm run setup     # creates backend/.env — open it to see or change ADMIN_PASSWORD
   npm run dev
   ```

2. Website:

   ```bash
   cd frontend
   npm install
   npm run dev       # http://localhost:5173
   ```

3. Admin app:

   ```bash
   cd admin
   npm install
   npm run dev       # http://localhost:5174 — sign in with ADMIN_PASSWORD from backend/.env
   ```

In development both Vite apps forward `/api`, `/uploads` and `/media` to the
backend, so no extra configuration is needed.

## Logo

The original logo files are in `frontend/src/asstes/`. The website uses
trimmed, compressed copies made from them in `frontend/public/brand/`:

| File | Used for |
| --- | --- |
| `logo-horizontal.webp` | Header (monogram beside "Mohe Events"), champagne gold |
| `logo-footer.webp` | Footer, logo without the small "A Unit of NGTP" line (that text is shown below it), champagne gold |
| `logo.webp` | Full logo, champagne gold (source of `logo-footer.webp`) |
| `logo-loader.webp` | Loading screen and the splash shown before the page's scripts load, amber gold |
| `favicon-32.png`, `favicon-192.png`, `apple-touch-icon.png` | Browser tab and phone home-screen icons |
| `share.jpg` (1200×630) | Picture shown when the site's link is shared (WhatsApp, Facebook…) |
| `logo-512.png` | Logo in the business details given to Google |

To change the logo, replace these files with new versions of the same name
(transparent PNG/WebP, same proportions), then rebuild the website.

## Search engines (SEO)

The website is built by JavaScript, so its HTML also carries a plain copy of
the content for search engines and link previews:

- **Title, description and link-preview tags** (Open Graph / Twitter) with `brand/share.jpg`.
- **Business details in Google's format** (JSON-LD `LocalBusiness`): name, address,
  phone, email, map position (read from the Google Map in Contact), areas served,
  social profiles, parent company and services.
- **The page text** (headings, services, testimonials, contact…) inside `#root`.
  The React app replaces it when it starts, so visitors see the normal site;
  visitors without JavaScript see this plain version.
- **`robots.txt` and `sitemap.xml`** (the sitemap lists the homepage and its photos).

All of it comes from the admin content. Set **Text & Captions → Brand & SEO →
Google & link previews → Website address** once the site is live; it is used for
the canonical address, link previews and the sitemap. City, state, PIN code and
areas served go into the business details.

The page-building code is `backend/src/lib/seo-page.js`. It is used in two places:

- **Backend serving the site** (`FRONTEND_DIST`, deploy option B): the page,
  `robots.txt` and `sitemap.xml` are built on every request, so admin changes
  show up immediately.
- **Website build** (`frontend/seo-plugin.js`, deploy option A): `npm run build`
  loads the content from `VITE_API_URL` and writes it into `dist/`. Admin changes
  reach search engines after the next build; set `SITE_REBUILD_HOOK` on the backend
  to have it start that build automatically (see Deploying). Without `VITE_API_URL`
  the default content is used.

The intro animation plays once per visit (browser tab), and never for search
engine robots. The admin app and the API are marked `noindex`.

After going live: add the site to Google Search Console, submit
`https://<your address>/sitemap.xml`, and set up a Google Business Profile with
the same name, address and phone as on the website.

## Where data lives

- **MongoDB** (when `MONGODB_URI` is set in `backend/.env`) — site images, gallery list, all website text, contact details and lists, as one document in the `site` collection.
- `backend/data/db.json` — the same content when MongoDB is not set up (created on first start).
- MongoDB GridFS bucket `photos` (collections `photos.files` / `photos.chunks`) — uploaded photos when MongoDB is set up and Google Drive is not connected.
- `backend/uploads/` — uploaded photos when neither MongoDB nor Google Drive is used.
- Google Drive folder "mohe-events" — uploaded photos when Drive is connected (you may rename it in Drive; the app finds it by its id).
- `backend/data/photo-sizes/` — smaller copies of uploaded photos for phones and the gallery (safe to delete; made again when needed).
- `backend/data/media-cache/` and `backend/data/photo-cache/` — local copies of Drive and MongoDB photos (safe to delete; refilled automatically).

Back up the MongoDB database (or `data/db.json`), and `uploads/` if you don't use
Drive. Deleting the content resets everything to the original images and text.

The original text lives in `backend/src/defaults.js` ("Reset" in the admin app
puts it back). The form fields, their limits and help text are defined once in
`backend/src/content-schema.js`; the admin app builds its forms from it. If
you change the defaults, copy them into `frontend/src/data/content.js` too
(the website's offline fallback).

## MongoDB

Put your connection string in `backend/.env` and restart the backend:

```
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/mohe-events
```

- The database name comes from the URI (`/mohe-events` above), or `MONGODB_DB`,
  otherwise `mohe_events`.
- On the first start with an empty database, the current `data/db.json` is
  copied in, so nothing typed in the admin app is lost. After that `db.json`
  is no longer used.
- Everything is one document (`{ _id: "site" }` in the `site` collection). Each
  save checks a version number, so several copies of the backend can share one
  database without overwriting each other's changes; each copy re-reads at most
  every `MONGODB_CACHE_MS` (2 s).
- Atlas: allow the server's IP under **Network Access**. If the password has
  special characters (`@ : / ? #`), URL-encode them in the URI.
- If the database can't be reached at startup, the backend stops with the
  reason (the password is never printed).

Uploaded photos are stored in MongoDB too (GridFS bucket `photos`), unless
Google Drive is connected in the admin Storage tab, which then takes over for
new uploads. Each server keeps a local copy of every photo it has served in
`data/photo-cache/` (deleting it is safe), and browsers cache photos for a
year: a photo's address changes whenever it is replaced. The Storage tab shows
how much space photos use. A free Atlas cluster holds 512 MB in total.

## Enquiry emails

The contact form opens WhatsApp with the details filled in. The backend can also
email each enquiry through Gmail, so it arrives even if the visitor never presses
send there. Enquiries are not stored.

1. Set up the `GOOGLE_*` settings as for Google Drive (next section). The same
   OAuth client and the same redirect address are used.
2. In the same Google Cloud project, enable the **Gmail API**, and under
   **Google Auth Platform -> Data Access** add the scope
   `https://www.googleapis.com/auth/gmail.send`.
3. In the admin app open **Email -> Connect Gmail**, then **Send test email**.

Mail goes to the connected account, or to `MAIL_TO` when that is set. In
"Testing" mode Google ends the connection after 7 days; publish the app to keep
it. Behind a proxy (Render), set `TRUST_PROXY=1`, so the limit of 5 enquiries per
10 minutes counts per visitor.

## Google Drive storage

With Drive connected, every uploaded photo is saved in a Drive folder the app
creates. Visitors still load photos from the backend (`/media/...`), which
keeps a local cache, so Drive files never need to be made public. The app uses
the `drive.file` permission: it can only see files it created, nothing else in
the Drive. Deleted photos go to the Drive bin (restorable for 30 days).

One-time Google Cloud setup (https://console.cloud.google.com, same project as the OAuth client):

1. **APIs & Services → Library**: enable **Google Drive API**.
2. **APIs & Services → Credentials** → your OAuth 2.0 Client ID (type *Web application*)
   → **Authorized redirect URIs** → add exactly `http://localhost:3030/api/drive/callback`
   (for production also add `https://<your-backend>/api/drive/callback`).
3. **Google Auth Platform → Audience**: while in *Testing*, add your Google account
   under *Test users*. Testing-mode connections expire after 7 days; click
   **Publish app** to keep the connection (drive.file needs no Google review).
4. Put the values in `backend/.env` (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
   `GOOGLE_REDIRECT_URI`, `GOOGLE_TOKEN_ENCRYPTION_KEY`), restart the backend,
   then in the admin app open **Storage → Connect Google Drive**.

The Google sign-in is stored encrypted (AES-256-GCM) with
`GOOGLE_TOKEN_ENCRYPTION_KEY`; changing that key means connecting again.
`PORT` must match the port in `GOOGLE_REDIRECT_URI`.

## API

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/content` | — | Site images, gallery, text (`settings`) and lists (`collections`) for the website |
| POST | `/api/enquiries` | — | Email an enquiry from the contact form. Limited to 5 per 10 minutes per visitor |
| POST | `/api/auth/login` | — | `{ password }` → `{ token }` |
| GET | `/api/auth/me` | admin | Check a session |
| PUT | `/api/site-images/:key` | admin | Multipart: `image` file or `url`, and/or `alt` |
| POST | `/api/site-images/:key/reset` | admin | Restore original image |
| PUT | `/api/site-images/:key/video` | admin | Multipart: `video` file. Background video of the slot (only `hero`) |
| DELETE | `/api/site-images/:key/video` | admin | Remove the background video |
| POST | `/api/gallery` | admin | Multipart: `images` files (≤20) or `url`; optional `alt`, `tall` |
| PATCH | `/api/gallery/:id` | admin | Multipart: `alt`, `tall`, `image` file or `url` |
| PUT | `/api/gallery/order` | admin | `{ ids: [...] }` full new order |
| DELETE | `/api/gallery/:id` | admin | Remove a photo (and its file) |
| GET | `/api/drive/status` | admin | Storage status: where uploads go, Drive connection, MongoDB photo usage |
| POST | `/api/drive/connect` | admin | `{ returnTo }` → `{ url }` Google sign-in address |
| GET | `/api/drive/callback` | — | Google redirects here after sign-in |
| POST | `/api/drive/disconnect` | admin | Revoke and forget the Drive connection |
| GET | `/api/gmail/status` | admin | Gmail connection used for enquiry emails |
| POST | `/api/gmail/connect` | admin | `{ returnTo }` → `{ url }` Google sign-in address |
| POST | `/api/gmail/test` | admin | Send a test email |
| POST | `/api/gmail/disconnect` | admin | Forget the Gmail connection |
| GET | `/media/:name` | — | A Drive-stored photo (cached). `?w=` gives a smaller copy |
| GET | `/photos/:name` | — | A MongoDB-stored photo (cached). `?w=` gives a smaller copy |
| GET | `/uploads/:name` | — | A photo stored on this server. `?w=` gives a smaller copy |
| GET | `/robots.txt`, `/sitemap.xml` | — | Only when the backend serves the website (`FRONTEND_DIST`) |
| GET | `/api/schema` | admin | Form definitions for text groups and lists |
| PUT | `/api/settings/:group` | admin | JSON: changed fields of one text group (e.g. `contact`, `hero`) |
| POST | `/api/settings/:group/reset` | admin | Restore a text group's original wording |
| POST | `/api/collections/:list` | admin | JSON: add an item to a list (`socials`, `stats`, `services`, `whyUs`, `process`, `testimonials`) |
| PATCH | `/api/collections/:list/:id` | admin | JSON: changed fields of one item |
| DELETE | `/api/collections/:list/:id` | admin | Delete an item |
| PUT | `/api/collections/:list/order` | admin | `{ ids: [...] }` full new order |
| POST | `/api/collections/:list/reset` | admin | Restore a list to the original items |

Admin requests send `Authorization: Bearer <token>`. Site image keys: `hero`, `about`, `testimonials`.

Uploads accept JPG, PNG, WebP, AVIF and GIF (10 MB each by default). Files are
checked by content, not just extension; SVG is refused. Ten wrong passwords
from one IP lock login for 15 minutes.

Uploaded photos are processed with [sharp](https://sharp.pixelplumbing.com/)
before they are stored (`backend/src/lib/photo-sizes.js`):

- turned upright (using the camera's orientation) and shrunk to at most 2400px on the longest side;
- saved as WebP (transparency is kept) — a 7 MB phone photo becomes roughly 0.3–0.6 MB;
- camera details and the GPS location phones store in photos are removed;
- GIFs are stored as they are (they may be animated); images over 100 megapixels are refused.

The website asks for smaller copies with `?w=` (480, 800, 960, 1200, 1280, 1600 or
2000 pixels wide), so phones and gallery thumbnails download much less. Copies are
made on first request and kept in `data/photo-sizes/`.

### Hero background video

In the admin app, Site Images → Hero background → **Upload video** adds a video
that plays silently on a loop behind the headline. It is saved at once (no
"Save changes"), and **Remove video** takes it off again.

- MP4 (H.264) or WebM, 50 MB at most (`MAX_VIDEO_MB`). `.mov` is refused: most browsers can't play it.
- The video is stored as uploaded, in the same place as photos. The server does not
  shrink or convert it, so export a short landscape clip (10–20 seconds, 1920×1080,
  under 10 MB) before uploading.
- The hero photo stays: it shows while the video loads, when a browser refuses to
  play it, and for visitors who turned on "reduce motion" or data saver.
- The video pauses while the hero is scrolled out of view.

## Deploying

The website and admin app are static. The backend needs a Node host. With
**MongoDB** set up it keeps both content and photos there and needs no
persistent disk, so any host works (Render, Railway, a VPS…). Without MongoDB,
give it a persistent disk for `data/` and `uploads/` (or connect Google Drive
for photos), or content and uploads disappear on every redeploy.

**Option A — separate hosts (recommended)**

1. Deploy `backend/` and set its environment variables (see `backend/.env.example`):
   `ADMIN_PASSWORD`, `JWT_SECRET`, `MONGODB_URI` (or `DATA_DIR` / `UPLOAD_DIR` on a persistent disk),
   `TRUST_PROXY=1`, the `GOOGLE_*` values with the production `GOOGLE_REDIRECT_URI`,
   and `CORS_ORIGIN` listing **both** the website and admin addresses,
   e.g. `https://moheevents.netlify.app,https://mohe-admin.netlify.app`.
2. Deploy `frontend/` as one Netlify site with `VITE_API_URL=https://your-backend.example.com`.
   The build reads the current content from that backend for search engines (see
   Search engines). To refresh it after admin changes, create a build hook in Netlify
   (Site configuration → Build & deploy → Build hooks) and set it on the backend as
   `SITE_REBUILD_HOOK`: the backend then starts a new build 2 minutes after the last change.
3. Deploy `admin/` as a second Netlify site (its own `netlify.toml` is included) with
   `VITE_API_URL=https://your-backend.example.com` and `VITE_SITE_URL=https://moheevents.netlify.app`.
   Keep the admin address private; it is also marked `noindex` for search engines.

**Option B — one server**

```bash
cd frontend && npm run build
cd ../admin && npm run build
cd ../backend && FRONTEND_DIST=../frontend/dist ADMIN_DIST=../admin/dist npm start
```

The backend then serves the website at `/`, the admin app at `/admin/`, the API
and uploads from one address. The website's page, `robots.txt` and `sitemap.xml`
always carry the latest admin content; no rebuild is needed after edits.
#   m o h e - e v e n t  
 