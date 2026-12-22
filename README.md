# Hans Santos · Portfolio

**Live: [hansue1.github.io](https://hansue1.github.io/)**

[![Hero of the portfolio: Build it. Trace it.](images/og.jpg)](https://hansue1.github.io/)

The portfolio of Hans Curt Austin C. Santos, a Computer Science student at National University specializing in Digital Forensics. It is a static page with a few interactive pieces where they earn their place.

## Highlights

- **A title you fly into.** "Software developer" is cut out of a live WebGL surface. Scrolling takes the camera through a letter into four short chapters, and a skip button goes straight to the portfolio.
- **A 3D crime scene.** The Investigate chapter is a dark room with five pieces of digital evidence. The pointer is the flashlight, and each piece you pick up recovers part of the sentence.
- **A city built from git history.** In the Build chapter, public repositories are buildings: height is lines of code, floors are languages, and a timeline rewinds the commits.
- **Live GitHub activity.** The contributions graph tops up GitHub's calendar with recent commits, so today's work shows up today.
- **Works for everyone.** Keyboard navigation, visible focus, screen-reader text and reduced-motion support. The main content also works without JavaScript.

## Built with

| Part | Technology |
| --- | --- |
| Page | HTML, CSS and JavaScript, with no framework |
| Interactive islands | React 19, TypeScript, Tailwind CSS 4, bundled by Vite |
| Motion | GSAP with ScrollTrigger |
| Graphics | three.js for the crime scene, and WebGL shaders adapted from [React Bits](https://reactbits.dev) |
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
js/motion.js            hero entrance, tape, UV lamp, profile card
js/github-graph.js      contributions graph and live repository count
js/components/          WebGL components in plain JavaScript
js/react/               built output of src/ (do not edit)
src/islands/            where each React component mounts on the page
src/components/         title, chapters, city, archive and side menu
src/components/ui/      third-party components, adapted
src/crime-scene/        the 3D room, its own bundle
models/crime-scene/     3D models and textures
src/data/               numbers behind the city, generated
tools/                  smoke test, version hashes, city data, resume PDFs
```

## Change the content

| To change | Edit |
| --- | --- |
| Text, projects, experience, field notes | `index.html` (a field note's full text is its `data-copy`) |
| Contact email | `CONTACT_EMAIL` in `js/main.js`, and the links in `index.html` |
| Labs and documents in the Archive | `src/components/archive-desk.tsx`. The Projects folder fills itself from the project cards. |
| Menus | The links in `index.html`, and `ITEMS` in `src/components/site-menu.tsx` for wide screens |
| The chapters inside the title | `src/components/about-chapters.tsx`. Its `EVIDENCE` list pairs each device with its words, in the order of `STOPS` in `src/crime-scene/scene.ts`. |
| Resume and CV | `tools/resume/*.html`, then `python tools/resume/build.py` |
| The city's numbers | `python tools/build-history.py`, then `npm run build` |

The resume and CV are public once pushed, so leave out private details such as a phone number.

## Technical notes

- **Layout.** Up to 560px is the phone layout and up to 820px the tablet one. From 821px each section's title sits in a narrow column beside its content. From 1200px a side menu replaces the top bar.
- **Look.** The page is an investigation at night: a dark blue wall, yellow barrier tape, ultraviolet light, and work pinned or taped up. The colours and fonts are the tokens at the top of `css/main.css`. The title's surface has its own colours in `src/components/name-portal.tsx`, the side menu in `src/components/site-menu.tsx`.
- **No lazy imports in `src/`.** A dynamic `import()` would load the React bundle a second time under a different address, and the two copies would clash. The crime scene is the one exception: it shares no code with the islands, so it is a second entry in `vite.config.ts`, loaded from the address in the `data-crime-scene` link in `index.html`.
- **Crime scene loading.** The browser fetches its code when idle. The models load only when a visitor gets close, and not at all with reduced motion, data saver or no WebGL. The words then show without the room.
- **Contact form.** There is no backend. It opens the visitor's email app with the message filled in.

## Contact

[LinkedIn](https://www.linkedin.com/in/hans-curt-austin-santos-3b1554391/) · [GitHub](https://github.com/HANSUE1) · [hans.rjj12@gmail.com](mailto:hans.rjj12@gmail.com)
