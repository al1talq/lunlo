# Lunlo desktop design preview

Download [Lunlo.html](Lunlo.html) using the GitHub **Download raw file** button and open it in a desktop browser. It includes the 3D scene, typeface and offline fallback images. The preview uses browser storage and fictional data. Phone pairing, course material launches and focus protection are simulated.

Choose **Continue as Alex**, then **Simulate phone approval**. Create a study space with a subject and first task. Use **Enter space** to land and **Ready** to prepare materials. **Start focus** is a separate step. Use the arrow keys or Ctrl+K to switch worlds. F2 opens the demo controls.

## Edit the preview

From this folder, run `python -m http.server 4291 --bind 127.0.0.1` and visit [the local preview](http://127.0.0.1:4291/index.html). The served and offline previews have separate storage.

- scene.js and skyfield.js handle the camera, travel and background.
- models.js, earth.js and terrain.js define the six worlds.
- app.js, state.js and ui.css handle interactions, local state and layout.
- shots contains the fallback renders for browsers without WebGL.

No build is needed to use the preview. To regenerate Lunlo.html with Rolldown 1.0.1 available, run `node pack.mjs`. To smoke-test the standalone file with Playwright 1.62.1 and Chrome available, run `node offline-copy.cjs`.

See THREE-LICENSE, InstrumentSans-OFL.txt and land-110m.LICENSE.txt for third-party notices.
