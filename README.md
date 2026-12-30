# Kube

Turn a glass cube and watch the balls fall toward the ground. Give the cube a quick toss to send them bouncing off the walls, or set gravity to zero and watch them drift.

![A transparent cube with twelve colorful balls and controls for gravity and ball count](preview.jpg)

## Play

Open [index.html](index.html) in a browser. The page runs offline and can be served directly from the repository root on GitHub Pages. No build step is required.

| Action | Mouse or touch | Keyboard |
| --- | --- | --- |
| Rotate | Drag | Arrow keys |
| Move | Shift + drag, right-drag, or drag with two fingers | Shift + arrow keys |
| Shake | Select Shake or double-click the scene | S |
| Pause or resume | Select the play or pause button | Space |
| Reset | Select the circular arrow | R |

Release the cube to let it spring back to the center. Pause to inspect the balls from any angle. The controls support 1–24 balls and gravity from 0 to 2 g. Sound starts muted, and the simulation starts paused when reduced motion is enabled.

## How it works

- [physics.js](physics.js) simulates gravity, collisions between balls, and impacts with moving walls. Low bounces get a small boost to keep the balls in motion.
- [renderer.js](renderer.js) uses WebGL 2 for the glass, lighting, and reflections. A Canvas 2D fallback draws the same simulation when WebGL 2 is unavailable.
- [app.js](app.js) handles input, animation timing, and optional impact sounds.

The code is available under the [MIT license](LICENSE). The bundled [Space Grotesk](fonts/space-grotesk-LICENSE.txt) and [IBM Plex Mono](fonts/plex-mono-LICENSE.txt) fonts use the SIL Open Font License.
