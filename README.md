# Zek's garden

A personal portfolio with a desk in a 3D garden. Look around, open the laptop, browse a book of paintings, or make something of your own.

I'm Zek, a computer science student at Texas State University with a minor in applied mathematics. This space brings together my software projects, research interests, and love of art and flowers.

## Explore the garden

- **The laptop** opens a Windows-inspired workspace with File Explorer, a Start menu, a calendar, and appearance settings. Browse projects, coursework samples, and images through its folders.
- **The art book** holds a collection of paintings with artist credits and source links. Turn the pages and inspect the artwork up close.
- **The research papers** introduce selected experiments and link to their repositories.
- **The sticky notes** let visitors leave a message when the site is running with its notes server.
- **The lamp and night mode** change the atmosphere. Switch to night to see stars and passing comets.

Drag to rotate the garden, scroll or pinch to zoom, and select an object on the desk to open it. The **A little guide** button provides instructions and direct links to the main desk items. Keyboard controls and reduced-motion preferences are supported.

## Make something

Inside the laptop, **Notepad** lets you write and download text, while **Sketchbook** provides drawing tools, an eraser, undo/redo, and PNG downloads. Saved documents stay in the same browser and appear in the laptop's file interface.

Open **Games** from the desktop, taskbar, or Start menu to play **Memory Match**. Match painting cards on a 6-, 8-, or 12-pair board, track your moves, and beat your browser-saved best score for each board size. Returning to the game library, switching apps, or minimizing keeps the current board; closing Games starts a fresh session. 2048 is planned as the next game.

The **Terminal** is a small interactive app with garden-themed commands. Try:

```text
help
projects
grow lavender
press
herbarium view
export lavender
```

Grow a flower, press it into your browser's herbarium, and export a PNG to keep. This terminal runs the site's own commands; it does not access your computer's shell.

## Run locally

The frontend uses HTML, CSS, JavaScript, and Three.js. There is no build step or Node.js dependency installation. Three.js is included in the repository.

From the repository root, start a static server with Python 3:

```sh
python -m http.server 5173 --directory zek-garden/dist
```

Open [localhost:5173](http://localhost:5173). Serve the site over HTTP rather than opening the HTML file directly, because it uses JavaScript modules and loads JSON content.

### Enable visitor notes

The optional Python backend serves the same frontend and saves submitted messages to an Excel workbook:

```sh
cd zek-garden
python -m pip install -r requirements.txt
python notes_server.py
```

Open [localhost:5174](http://localhost:5174). Notes are stored in `zek-garden/private/Visitor notes.xlsx`, which is excluded from Git and kept outside the public site directory.

For a hosted backend, run from `zek-garden/`:

```sh
waitress-serve --listen=0.0.0.0:8000 notes_server:app
```

Place the application behind HTTPS and set `ZEK_NOTES_DIR` to a private, persistent directory for the workbook. Back up that directory, and open a copy of the workbook if Excel would otherwise lock the active file.

## Project structure

| Path | Purpose |
| --- | --- |
| `zek-garden/dist/index.html` | Site entry point |
| `zek-garden/dist/garden.js` | Three.js scene, flowers, lighting, camera, and desk interactions |
| `zek-garden/dist/app.js` | Laptop apps, art book, research pages, navigation, and visitor-note form |
| `zek-garden/dist/games.js` | Games library and Memory Match logic and interface |
| `zek-garden/dist/games.css` | Scoped game layout, typography, card animation, and responsive styles |
| `zek-garden/dist/style.css` | Base styles and responsive layout |
| `zek-garden/dist/refinements.css` | Additional interface styling and animations |
| `zek-garden/dist/project-data.json` | Project descriptions and repository links |
| `zek-garden/dist/art-data.json` | Painting metadata, image paths, credits, and notes |
| `zek-garden/dist/explorer-library.js` | Sample files and folders shown in File Explorer |
| `zek-garden/dist/images/` | Local artwork and scene images |
| `zek-garden/dist/files/` | Downloadable sample documents |
| `zek-garden/dist/vendor/` | Vendored Three.js module |
| `zek-garden/notes_server.py` | Optional visitor-note API and static file server |
| `zek-garden/requirements.txt` | Python backend dependencies |

Despite its name, `dist/` contains the editable frontend files. There is no separate compilation step. Update the JSON files inside this directory to change the displayed projects or artwork.

## Hosting and saved data

Publish **`zek-garden/dist/`** as the site root on a static host. The portfolio and browser-local apps can run this way, but visitor-note submissions require the Python backend and its `/api/notes` endpoint. GitHub Pages alone cannot run that backend.

Notepad files, saved sketches, pressed flowers, and appearance preferences are stored locally in the visitor's browser. They do not sync between devices, and clearing browser storage removes them. Use the download or export controls to keep a separate copy.

Some artwork images load from Wikimedia Commons, and web fonts may require an internet connection. Font fallbacks are provided.

## Content and credits

This is an evolving personal portfolio. Some project reflections are still being filled in, and the downloadable profile summary is not a full résumé. The coursework and document examples in File Explorer are sample content.

Paintings remain credited to their artists, with source links in the art collection. Consult each source for image licensing and reuse information. The interactive garden is rendered with [Three.js](https://threejs.org/).

Find me on [GitHub](https://github.com/nikolas-AI) or [LinkedIn](https://www.linkedin.com/in/prashant-subedi).
