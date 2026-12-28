# Clerksy — Modern HR Landing Page

A responsive, accessible, and interactive landing page for **Clerksy**, a people-first HR partner helping growing companies build inclusive and compliant workplaces.

**Live Demo:** [shamsiddin7.github.io/claresky](https://shamsiddin7.github.io/claresky/)

## Highlights

- **Responsive Design** — Fluid grid and flex layouts across desktop, tablet, and mobile (`css/media.css`), complete with a collapsible mobile navigation drawer and sticky blur header.
- **Interactive Native Dialogs** — Accessible `<dialog closedby="any">` modals with light-dismiss, keyboard `Esc` handling, top-layer entry/exit animations (`@starting-style` + `transition-behavior: allow-discrete`), and cross-browser fallbacks:
  - **Discovery Call Booking** with a live team-size monthly plan estimator.
  - **E-book Resource Modal** (*A H(uman)R Experience*) with an instant browser-generated HR quick-start checklist download.
  - **Workspace Log In** and **Privacy & Compliance** dialogs.
- **Accessible Form Validation** — Uses `:user-invalid` / `:user-valid` with `aria-invalid`, dynamic `aria-describedby`, and a polite live region announcer across the newsletter and modal forms.
- **Scroll-Driven Reveal Animations** — Progressive enhancement using CSS `animation-timeline: view()` with an `IntersectionObserver` fallback and full `prefers-reduced-motion` support.
- **Optimized Assets** — Clean semantic HTML5, proper `Recoleta` (`.woff2`) and `NotoSans` typography weights with `font-display: swap`, lazy-loaded imagery, and crisp inline SVG botanical artwork.

## Project Structure

```text
.
├── index.html
├── css/
│   ├── fonts.css
│   ├── main.css
│   └── media.css
├── js/
│   └── main.js
├── fonts/
│   ├── NotoSans/
│   └── Recoleta/
└── img/
```

## Run Locally

Open `index.html` directly in your browser, or serve the folder with any static server:

```bash
npx serve .
```

## Tech Stack

- Semantic HTML5
- Modern CSS3 (Custom Properties, Grid, Flexbox, `@starting-style`, Scroll-Driven Animations)
- Vanilla JavaScript (ES6+, `<dialog>`, Constraint Validation API, `IntersectionObserver`)
