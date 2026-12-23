# Art direction demo

A playable comparison of four looks for Jump Quest. `sim.js` holds the game slice, and each `render-*.js` draws it its own way. This folder is separate from the game and is not part of its build.

Handmade 3D (the 3D one, `toy` in the code) is split up: `toy-kit.js` makes the materials and sculpting tools, `toy-cast.js` the characters, `toy-sky.js` the sky, the far country and the focus and glow, `toy-fx.js` the fire, smoke, leaves and birds, and `render-toy.js` the level.

To run it, serve this folder (`python3 -m http.server`) and open the page. Handmade 3D loads three.js from a CDN.
