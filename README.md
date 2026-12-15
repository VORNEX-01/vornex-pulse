# Squeeze Club Hero

[Download the standalone HTML](https://github.com/madebysourasith-sudo/squeeze-club-hero/releases/latest/download/index.html) and open it in a browser. The entire hero runs offline, including the 3D models, fonts and effects.

![Yuzu Pop with a chilled can, sliced citrus and ice](preview.jpg)

## Try it

- Drag the can to tilt it and watch the condensation move.
- On desktop, take the browser out of full screen and shake the window left and right to pop the tab. Dragging the can only tilts it.
- Use the arrow keys or open **Flavors** to try Yuzu, Peach and Lime.
- Hover over the shop button for liquid ripples and drips. Turn on **FX** for sound.

The intro plays once per session. Reduced motion skips the intro and shake effects. Browsers without WebGL 2 use a still can. The shopping cart is a local demo and never submits orders.

## Edit and rebuild

Use Node.js 20 or newer. Edit `shell.html`, `style.css` and the JavaScript modules starting at `main.js`. Run the following from the repository root.

```sh
npm install
npm run build
```

The build embeds the assets and scripts into `index.html`. Only that file is needed to run or host the hero. The Three.js, Bangers and Outfit license notices are in `assets/` and included in the HTML.

[Full Squeeze Club project](https://github.com/madebysourasith-sudo/squeeze-club)
