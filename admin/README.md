# Mohe Events — Admin App

Separate, password-protected app for managing the website's images, text and
contact details:

- **Gallery**: upload, add by link, describe, mark tall, reorder, replace, delete. Uploaded photos are shrunk automatically (max 2400px, WebP, location data removed), so photos straight from a phone are fine.
- **Site Images**: hero background, About photo, testimonials background.
- **Text & Captions**: all headings and captions, plus the stats, services,
  "why choose us", process and testimonials lists (add, edit, reorder, delete,
  reset).
- **Contact & Social**: phone, email, address, hours, Google Map, contact form
  wording, and social media links.
- **Storage**: where uploads are saved (MongoDB, Google Drive or the server), space used, and the optional Google Drive connection.

The text forms are built from the backend's `/api/schema`, so new fields added
in `backend/src/content-schema.js` appear here without admin code changes.
Unsaved edits are guarded: switching section or tab, or closing the page, asks
first.

It talks only to the backend (`../backend`); it shares no code with the public
website (`../frontend`).

```bash
npm install
npm run dev      # http://localhost:5174 (backend must be running on :3030)
npm run build    # static files in dist/
```

Sign in with `ADMIN_PASSWORD` from `backend/.env`.

Environment (see `.env.example`):

- `VITE_API_URL` — backend address for production builds. Leave empty in
  development, or when the backend serves this build itself at `/admin/`.
- `VITE_SITE_URL` — public website address for the "View site" links.

The **Storage** tab connects Google Drive (see the root README for the Google Cloud setup).

The build uses relative asset paths, so it works at a domain root or under `/admin/`.
