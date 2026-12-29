# Mohe Events — Luxury Wedding & Event Management Website

A single-page, light and classic website for **Mohe Events** (A Unit of New Gehlot Tent Palace), built with React + Vite + Tailwind CSS + Framer Motion + GSAP.

## Tech Stack
- React 18 + Vite 5
- Tailwind CSS 3 (light theme built from the logo gold)
- Framer Motion (intro, menu, process steps, lightbox)
- GSAP + ScrollTrigger (fade-up scroll animations)
- React Icons

## Folder Structure
```
src/
├── components/      # Reusable UI: Navbar, Loader, Photo, SectionHeading, Icons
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
- **Colors / fonts**: edit `tailwind.config.js` (`paper`, `champagne`, `gold`, `bronze`, `umber` tokens), the shared styles in `src/index.css`, and the Google Fonts link in `index.html`.
- **Images**: the hero, about, testimonials background and portfolio gallery are managed in the separate admin app (`../admin`, data served by `../backend`). See the root `README.md` for setup. `src/data/content.js` keeps fallback images used only when the backend can't be reached.
- **Loader duration**: adjust `SHOW_FOR` in `src/components/Loader.jsx` (currently 1.6s + 0.6s fade).

## Notes
- Reduced-motion preferences are respected globally via `src/index.css`.
- The contact form opens WhatsApp with the enquiry written out; the visitor presses send there. It goes to the WhatsApp link in the admin's social links, or to the contact phone number if there is none (`src/lib/whatsapp.js`).
- The Google Map section is a styled placeholder — replace with a real embedded `<iframe>` Google Maps embed for the Char Khamba, Jodhpur address.
