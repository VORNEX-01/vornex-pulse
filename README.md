# VORNEX PULSE

**Real Fruit. Relentless Fizz.**

VORNEX PULSE is an immersive beverage storefront concept built around three sparkling fruit flavors: Yuzu, Peach and Lime. The experience combines a real-time 3D product scene, expressive motion design and a fully interactive concept shop.

## Experience

- Explore three flavor identities with live color and copy transitions.
- Inspect a detailed 3D can with fruit, ice, condensation, liquid and carbonation effects.
- Interact with the product scene using pointer, touch and keyboard controls.
- Open the flavor guide and brand story.
- Add six-packs to a persistent local cart, adjust quantities and review a demo checkout.
- Enable optional sound effects.
- Enjoy responsive layouts, reduced-motion support and a still-image fallback when WebGL 2 is unavailable.

## Technology

- JavaScript ES modules
- Three.js
- WebGL 2
- esbuild
- CSS animations and responsive layouts

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run build
python -m http.server 4173
```

Open `http://localhost:4173`.

The build creates a self-contained `index.html` with bundled scripts, fonts, textures and 3D assets. The generated page can be hosted as a static site.

## Project structure

- `shell.html` — semantic page structure and loading experience
- `style.css` — visual system, responsive behavior and motion
- `main.js` — flavor navigation, cart and storefront interactions
- `journey.js` and supporting modules — Three.js scene and product effects
- `assets/` — textures, models, fonts and third-party license notices
- `build.mjs` — standalone HTML build pipeline

## Demo scope

This is a front-end concept experience. The cart is stored locally in the browser; checkout does not process payments or submit real orders. No production inventory, payment or fulfillment service is connected.

## Attribution

VORNEX PULSE is a branded adaptation of the original Squeeze Club Hero project by [madebysourasith-sudo](https://github.com/madebysourasith-sudo/squeeze-club-hero). The original 3D scene, source modules and included assets have been retained and adapted. Their original notices and third-party font/Three.js license files remain in `assets/`. This repository does not claim authorship of the upstream work or grant rights beyond those provided by the respective rights holders.
