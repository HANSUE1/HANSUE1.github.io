# Hans Santos · Portfolio

**Live: [hansue1.github.io](https://hansue1.github.io/)**

[![A small Manila town with a jeepney, the setting of the portfolio](images/og.jpg)](https://hansue1.github.io/)

The portfolio of Hans Curt Austin C. Santos, a Computer Science student at National University specializing in Digital Forensics. It is a static page with a few interactive pieces where they earn their place.

## Highlights

- **A jeepney ride.** The page is a small Manila town. Scrolling drives a jeepney from my desk past every project, my university and the hackathon, to the post office where you can write to me. Click the jeepney to honk.
- **3D looks, flat costs.** The town is a 3D model that was turned into pictures in advance, so riding through it only slides pictures. It stays smooth on a low-end laptop.
- **A city built from git history.** Public repositories are buildings: height is lines of code, floors are languages, and a timeline rewinds the commits.
- **A 3D crime scene.** One stop is a digital forensics lab you can enter: a dark room with five pieces of evidence, lit by your pointer. It loads only when you go inside.
- **Live GitHub activity.** The contributions graph tops up GitHub's calendar with recent commits, so today's work shows up today.
- **Works for everyone.** Keyboard navigation, visible focus, screen-reader text and reduced-motion support. The main content also works without JavaScript.

## Built with

| Part | Technology |
| --- | --- |
| Page | HTML, CSS and JavaScript, with no framework |
| Interactive islands | React 19 and TypeScript, bundled by Vite |
| The town | Modelled in three.js, drawn into tiles by `tools/render-town.py` |
| The crime scene | three.js in a worker |
| 3D models and textures | [Poly Haven](https://polyhaven.com) (CC0), made smaller for the web. The devices, markers and tape are built in code. |
| Hosting | GitHub Pages |

## Run it

The built files are committed, so any static server works:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

To work on it you need Node.js. The tests also need Python with [Playwright](https://playwright.dev/python/).

```bash
npm install
npm run build            # after a change in src/: type-check, bundle to js/react/, refresh the ?v= hashes
npm run stamp            # after a change in css/ or js/ only: refresh the ?v= hashes
npm run watch            # rebuild src/ on every save
python tools/smoke.py    # check the site in a real browser before you push
```

Commit `js/react/` and `index.html` with your changes. GitHub Pages serves them as they are, and the `?v=` hashes are what make browsers load the new files.

## Structure

```
index.html              content, meta tags and the icon sprite
css/main.css            design tokens, the town, stops, then breakpoints
css/components/         styles of the city and the crime scene
js/ride.js              the ride: scrolling moves the town
js/town-map.js          where the town's pictures belong (generated)
js/main.js              navigation, article dialog, contact form
js/motion.js            panels' parts rise into place
js/github-graph.js      contributions graph and live repository count
js/react/               built output of src/ (do not edit)
src/islands/            starts the city and the crime scene
src/components/         the city (city-scene.ts draws it) and the crime scene's page side
src/crime-scene/        the 3D room. room.ts is the page's side, worker.ts the room's own thread
models/crime-scene/     3D models, textures and its baked light (light-baked.webp, from light.webp)
src/data/               numbers behind the city (generated)
images/town/            the town: 1x and 2x tiles, the jeepney, and overviews (generated)
tools/town/             the 3D town itself
tools/                  smoke test, version hashes, town pictures, city data, resume PDFs
```

## Change the content

| To change | Edit |
| --- | --- |
| Text, projects, experience, notes | `index.html` (a note's full text is its `data-copy`) |
| Contact email | `CONTACT_EMAIL` in `js/main.js`, and the links in `index.html` |
| The Archive's folders | The `folder` blocks in `index.html` |
| The town | `tools/town/`. Look at a stop with `python tools/render-town.py look.jpg tools`, then run it without arguments and `npm run stamp`. It takes about 3 minutes and needs a graphics card. |
| Menu | The links in `.route` in `index.html` |
| A project's screenshot | `images/project-*.webp` |
| The words hidden in the crime scene | `EVIDENCE` in `src/components/investigate.tsx`, in the order of `STOPS` in `src/crime-scene/furniture.ts` |
| Resume and CV | `tools/resume/*.html`, then `python tools/resume/build.py` |
| The city's numbers | `python tools/build-history.py`, then `npm run build` |

The resume and CV are public once pushed, so leave out private details such as a phone number.

## Technical notes

- **Layout.** Up to 820px the jeepney drives above the panels, from 821px beside them. `js/ride.js` uses the same width.
- **Look.** White panels on the town, in one font, Archivo. Jeepney red marks what you can press and where you are. Colours and font are the tokens at the top of `css/main.css`. The crime scene keeps its own look, in `css/components/investigate.css`.
- **Stops.** Each `data-stop` in `index.html` names a place in the town. The jeepney waits there while its panel is in view, and drives in the space between two panels.
- **Smoothness.** Where the browser has `ScrollTimeline`, the ride is tied to the scrollbar and the browser moves it by itself, even while the page's own code is busy. Elsewhere `js/ride.js` moves it in every frame. Only pictures near the window are loaded. Small machines and data saver get the lighter set.
- **Keep scrolling cheap.** Move things with `transform` and `opacity` only. Heavy work belongs in an idle moment, as in `src/islands/build-city.tsx`.
- **The crime scene has its own thread.** Everything in `src/crime-scene/` except `room.ts` runs in a worker. `messages.ts` lists what the two sides say to each other. There is no `document` or `window` in the worker. Browsers without `OffscreenCanvas` run the same file on the page itself. If frames come late, `pace.ts` lowers its resolution. With data saver, or where it cannot run, a still takes its place.
- **No lazy imports in `src/`.** A dynamic `import()` would load the React bundle a second time under a different address, and the two copies would clash. The room's worker shares no code with the islands, so it is a second entry in `vite.config.ts`, started from the address in the `data-room` link in `index.html`.
- **Contact form.** There is no backend. It opens the visitor's email app with the message filled in.

## Contact

[LinkedIn](https://www.linkedin.com/in/hans-curt-austin-santos-3b1554391/) · [GitHub](https://github.com/HANSUE1) · [hans.rjj12@gmail.com](mailto:hans.rjj12@gmail.com)
