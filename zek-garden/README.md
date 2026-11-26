# Zek’s garden portfolio

Buildless, browser-local portfolio. Serve `dist/` with any static HTTP server, for example `python -m http.server 5173 --directory dist`.

## Editing

- `dist/project-data.json`: modular project collection. Each record contains name, URL, summary, language, problem, contribution, approach, results, and lessons.
- `dist/art-data.json`: artwork metadata, local image path, original museum source, and appreciation note.
- `dist/app.js`: journal, research, contact, résumé summary, desktop interface, and sketchbook.
- `dist/garden.js`: Three.js geometry, lighting, materials, flora, and desk anchors.
- `dist/style.css`: responsive layout, typography, focus states, and reduced-motion styles.

No build step or account is required. Three.js is vendored. Fonts have system fallbacks. Artwork is attributed to its creators; editorial appreciation notes are explicitly identified as drafts. Drawings are retained in page memory and exported as PNG, with bounded undo history.

## Content still needed from Zek

Full résumé file, preferred contact email if desired, personal project contributions and lessons not documented in repositories, and personal painting selections/appreciation notes. Experience and publications are not invented.

The laptop is a Windows-inspired web interface with working project navigation, minimizing/restoring, Start menu, and apps. It does not execute Windows programs.

## Design decisions

Software/personal portfolio. User-directed white 3D world, garden, and desk replace the skill’s generic marketing-page layouts. The requested carousel, credited painting notes, smaller typography, and object-based navigation take precedence over conflicting Taste defaults. Green ink, terracotta accents, Caslon display headings and DM Sans interface text. Purposeful motion: a one-time introduction, gentle pausable flower movement, and hover/press feedback. Native dialog provides modal focus trapping and Escape dismissal. Direct navigation duplicates spatial entrances.

## November 26 refinement

Curved petal and leaf surfaces, layered flower heads, bent stems, and clustered planting replace the original flattened-sphere flowers. Interactive desk groups are excluded from static batching to preserve raycast navigation. Mobile object controls use a wrapping dock, and research/drawing also appear in direct navigation. The laptop uses a blue desktop palette. JavaScript syntax checks passed; rendered browser verification was blocked by a local connection timeout. The retained hosting project returned project_not_found; no replacement project was created.

## Visitor notes
Run `python -m pip install -r requirements.txt` and `python notes_server.py` from the project directory. Open http://127.0.0.1:5174. Notes are appended to `private/Visitor notes.xlsx`. Open a copy for reading if Excel locks the original.
For public hosting, serve the same application with `waitress-serve --listen=0.0.0.0:8000 notes_server:app` behind HTTPS. Set `ZEK_NOTES_DIR` to a private persistent directory shared by the server processes. Serve only the application, never the project root. A static-only preview cannot collect submissions. Back up the workbook.
