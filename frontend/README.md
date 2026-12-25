# Mohe Events — Luxury Wedding & Event Management Website

A single-page, cinematic luxury website for **Mohe Events** (A Unit of New Gehlot Tent Palace), built with React + Vite + Tailwind CSS + Framer Motion + GSAP.

## Tech Stack
- React 18 + Vite 5
- Tailwind CSS 3 (custom gold/ink luxury theme)
- Framer Motion (scroll reveals, magnetic buttons, carousel, lightbox)
- GSAP + ScrollTrigger (fade-up scroll animations)
- React Icons

## Folder Structure
```
src/
├── components/      # Reusable UI: Navbar, Loader, Cursor, Buttons, Icons
├── sections/         # Page sections: Hero, About, Services, Portfolio, etc.
├── assets/           # Static assets (add your own logo/images here)
├── animations/       # GSAP ScrollTrigger hook
├── hooks/            # useCountUp, useMousePosition
├── context/          # ContentContext — loads images from the backend
├── lib/              # api.js — backend client
├── data/             # content.js — brand copy, data, fallback images
├── App.jsx
└── main.jsx
```

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the dev server:
   ```bash
   npm run dev
   ```
   Open the printed local URL (usually `http://localhost:5173`).

3. Build for production:
   ```bash
   npm run build
   npm run preview
   ```

## Customizing

- **Brand details, services, testimonials, stats**: edit `src/data/content.js`.
- **Colors / fonts**: edit `tailwind.config.js` (`gold`, `ink`, `ivory`, `champagne` tokens) and the Google Fonts link in `index.html`.
- **Images**: the hero, about, testimonials background and portfolio gallery are managed in the separate admin app (`../admin`, data served by `../backend`). See the root `README.md` for setup. `src/data/content.js` keeps fallback images used only when the backend can't be reached.
- **Loader duration**: adjust the timeout in `src/components/Loader.jsx` (currently 3.4s + 0.7s exit).

## Notes
- The custom luxury cursor is desktop-only (disabled on touch/mobile widths) for usability.
- Reduced-motion preferences are respected globally via `src/index.css`.
- The contact form currently performs client-side validation only — wire `handleSubmit` in `src/sections/Contact.jsx` to your backend, form service (e.g. Formspree), or email API to receive real enquiries.
- The Google Map section is a styled placeholder — replace with a real embedded `<iframe>` Google Maps embed for the Char Khamba, Jodhpur address.
