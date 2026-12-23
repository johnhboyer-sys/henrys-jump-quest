# Art direction demo

A playable look at Jump Quest's new graphics: Green Hills in four styles, then one scene from each other world in the style suggested for it. `sim.js` holds the rules and the six short levels, and each `render-*.js` draws them its own way. `app.js` runs the page and the world and style pickers. This folder is separate from the game and is not part of its build.

| World | Style | Boss |
| --- | --- | --- |
| `home` Green Hills | all four | Shellcracker |
| `ice` Frostfire Caves | pixel | Boo Boo Bot Head |
| `space` The Star Road | 3D | Galactic Raider |
| `storm` Stormy Heights | 3D | Thunder Raider |
| `castle` Gigalith's Throne | pixel | Gigalith |
| `party` Birthday Party | pixel | Birthday Cake |

16-Bit Sunset (`pixel`) is split up: `pixel-kit.js` has the drawing tools, `pixel-cast.js` the newer enemies and bosses, `pixel-worlds.js` the ice, castle and party scenes, and `render-pixel.js` the heroes, Green Hills and the frame loop.

Handmade 3D (the 3D one, `toy` in the code) is split up: `toy-kit.js` makes the materials and sculpting tools, `toy-cast.js` the characters, `toy-sky.js` the sky, the far country and the focus and glow, `toy-fx.js` the fire, smoke, leaves and birds, and `render-toy.js` Green Hills and the frame loop. The two other 3D worlds are `toy-space.js` and `toy-storm.js`. They share `toy-land.js` for ground, plants and fur, `toy-critters.js` for the newer enemies, and `toy-raiders.js` for their bosses.

To run it, serve this folder (`python3 -m http.server`) and open the page. Handmade 3D loads three.js from a CDN.
