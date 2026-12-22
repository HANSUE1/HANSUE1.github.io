# Hans Santos · Portfolio

**Live: [hansue1.github.io](https://hansue1.github.io/)**

[![Hero of the portfolio: Build it. Trace it.](images/og.jpg)](https://hansue1.github.io/)

The portfolio of Hans Curt Austin C. Santos, a Computer Science student at National University specializing in Digital Forensics. It is a static page with a few interactive pieces where they earn their place.

## Highlights

- **One room.** The whole page happens in the 3D crime scene. It is drawn live behind the page, and scrolling walks the camera from the desk to the shelves, the workbench and the window. The pointer is a flashlight.
- **A title you fly into.** "Software developer" is cut out of the dark, with the room behind the letters. Scrolling takes the camera through a letter into four short chapters, and a skip button goes straight to the portfolio.
- **A 3D crime scene.** The Investigate chapter is a dark room at night, with five pieces of digital evidence. The pointer is the flashlight, and each piece you pick up recovers part of the sentence.
- **A city built from git history.** In the Build chapter, public repositories are buildings: height is lines of code, floors are languages, and a timeline rewinds the commits.
- **Live GitHub activity.** The contributions graph tops up GitHub's calendar with recent commits, so today's work shows up today.
- **Works for everyone.** Keyboard navigation, visible focus, screen-reader text and reduced-motion support. The main content also works without JavaScript.

## Built with

| Part | Technology |
| --- | --- |
| Page | HTML, CSS and JavaScript, with no framework |
| Interactive islands | React 19 and TypeScript, bundled by Vite |
| Motion | GSAP with ScrollTrigger |
| Graphics | three.js |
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
css/main.css            design tokens, sections, then breakpoints
css/components/         styles for the larger components
js/main.js              navigation, deep links, article dialog, contact form
js/motion.js            what moves as the page scrolls
js/github-graph.js      contributions graph and live repository count
js/react/               built output of src/ (do not edit)
src/islands/            the title, and the walk through the room behind the page
src/components/         title, chapters and city
src/components/ui/      third-party components, adapted
src/components/chapters/ one file for each chapter inside the title
src/crime-scene/        the 3D room. room.ts is the page's side, worker.ts the room's own thread
models/crime-scene/     3D models, textures and its baked light (light-baked.webp, from light.webp)
src/data/               numbers behind the city (generated), and the camera positions of the room
images/room/            stills of the room, made by tools/room-stills.py
tools/                  smoke test, version hashes, room stills and light, city data, resume PDFs
```

## Change the content

| To change | Edit |
| --- | --- |
| Text, projects, experience, field notes | `index.html` (a field note's full text is its `data-copy`) |
| Contact email | `CONTACT_EMAIL` in `js/main.js`, and the links in `index.html` |
| The Archive's folders | The `folder` blocks in `index.html` |
| Where the camera stands | `src/data/room-shots.json`, then `npm run build` and `python tools/room-stills.py` |
| Menu | The links in `index.html` |
| A project's screenshot | `images/project-*.webp` |
| The chapters inside the title | `src/components/chapters/`. The words are in `shared.ts`; its `EVIDENCE` list pairs each device with its words, in the order of `STOPS` in `src/crime-scene/furniture.ts`. |
| Resume and CV | `tools/resume/*.html`, then `python tools/resume/build.py` |
| The city's numbers | `python tools/build-history.py`, then `npm run build` |

The resume and CV are public once pushed, so leave out private details such as a phone number.

## Technical notes

- **Layout.** Up to 560px is the phone layout and up to 820px the tablet one. From 821px the words stand beside the room, and the hero is taller than the window so the camera has a way to go.
- **Look.** The room's own dark, with paper-coloured type in one font, Bricolage Grotesque. Crime-tape yellow is only for focus and selection. The Investigate chapter keeps its own fonts, set in `css/components/about-chapters.css`. Colours and font are the tokens at the top of `css/main.css`.
- **The room behind the page.** Sections marked `data-shot` in `index.html` are see-through and show it. There is one room on one canvas, and `src/crime-scene/room.ts` moves it between the Investigate chapter and the page. Phones, reduced motion, data saver and machines that cannot keep up get stills from `images/room/`.
- **The room has its own thread.** Everything in `src/crime-scene/` except `room.ts` runs in a worker, so loading or drawing the room can never hold up scrolling. `messages.ts` lists what the two sides say to each other. There is no `document` or `window` in the worker. Browsers without `OffscreenCanvas`, such as older Safari, run the same file on the page itself.
- **Loading the room.** With a mouse and a wide window it starts once the page has loaded; elsewhere when the Investigate chapter is reached; not at all with reduced motion or data saver. It is handed to the graphics card in small pieces (`warmUp` in `scene.ts`), because the page is drawn by the same card. If frames still come late, `pace.ts` lowers the room's resolution, and as a last resort the page goes back to the stills.
- **Keep scrolling cheap.** Don't change a CSS variable on a large element in every frame: everything inside it gets restyled. Set it on the few elements that use it, or use `transform` and `opacity`.
- **No lazy imports in `src/`.** A dynamic `import()` would load the React bundle a second time under a different address, and the two copies would clash. The room's worker shares no code with the islands, so it is a second entry in `vite.config.ts`, started from the address in the `data-room` link in `index.html`.
- **Contact form.** There is no backend. It opens the visitor's email app with the message filled in.

## Contact

[LinkedIn](https://www.linkedin.com/in/hans-curt-austin-santos-3b1554391/) · [GitHub](https://github.com/HANSUE1) · [hans.rjj12@gmail.com](mailto:hans.rjj12@gmail.com)
