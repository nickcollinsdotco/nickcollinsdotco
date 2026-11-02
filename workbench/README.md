# Workbench

Nick Collins’ home for interface experiments. Browse live components, tune their controls, keep named variations, and collect the next idea.

This is a React + TypeScript + Vite app inside the existing repository, published on Vercel and configured for **lab.nickcollins.co/**. The gallery matches the site's neutral black/white styling, Open Sauce Sans and Geist Mono typography, and blue (`#0011FF`) light-mode / yellow (`#FFEE00`) dark-mode accents. The Framer component and the original `Inspo/` archive are unchanged.

The interface uses a compact top navigation, a two-column live specimen gallery, and a canvas/properties editor. Shared tokens keep the shell consistent across both themes. Native controls and dialogs handle keyboard access and focus; the component demos keep their own visual styles.

## Run it

Requires Node.js 22.12+ (built and checked with Node 24).

```powershell
cd C:\Users\nfbco\Documents\GITHUB\nickcollinsdotco\workbench
npm ci
npm run dev
```

Open the local URL printed by Vite (normally http://127.0.0.1:5173/lab/).

```powershell
npm run build     # TypeScript check + static production build
npm run preview   # Serve the production build locally
npm test          # Playwright workflows + axe accessibility checks
```

If Playwright needs its browser on a new machine, run `npx playwright install chromium` once. Tests run their own server on port 4175. They use fresh browser contexts and do not change your notebook.

## What works now

- Six original studies: Budget pulse, Signal field, Model selector, Tactile stack, Magnetic action, and Type in motion.
- Live gallery with category filters, text search (`/` shortcut), and favorites.
- Focused preview with component controls, wide/narrow stage, background choices, replay, and reduced motion.
- Named variations, saved in your browser.
- Copy-link sharing: the URL carries the experiment ID and current control values.
- Presentation mode with a clean stage and return link.
- Source viewer: copy or download the component, CSS, shared types, and a usage example with your current values.
- Idea notebook: title, brief, reference, status, editable notes, and Markdown briefs for a coding agent.
- Versioned JSON notebook export/import. Imports merge by entry ID; matching IDs use the imported entry. Unknown component IDs are ignored. Export before importing if you want to retain conflicting versions.
- Inspiration shelf with links and visible credits.
- Light/dark switch in the workspace and presentation view. Follows the system until you choose a mode, remembers that choice, and syncs it between tabs. Switching remains usable if browser storage is blocked.

These are original studies of the references’ ideas, not pixel-perfect reproductions. Demos use sample data; model selection does not call an API. A saved variation stores controls, not transient in-demo interactions (such as the selected day or whether a stack is open).

## Add an experiment

```powershell
npm run new -- my-component
```

This creates:

```text
src/experiments/my-component/
  Demo.tsx       # A working starter component
  styles.css     # Scoped styles
  meta.ts        # Title, category, credits, tags, and controls
```

The registry discovers `src/experiments/*/meta.ts` automatically. No app-shell changes are needed. The scaffold refuses to overwrite an existing component or accept a path as a slug.

1. Build the interaction in `Demo.tsx`. It receives `{ values, reducedMotion }`.
2. Keep CSS selectors scoped to the component; e.g. `.my-component-demo`.
3. Describe the useful dials in `meta.ts`. Supported control types: `range`, `color`, `text`, `select`, `toggle`.
4. Keep the metadata `id` identical to the folder name. Set the category to `Cards`, `Inputs`, `Motion`, or `Typography`.
5. Credit the specific reference when available, and describe how to interact with the component in `hint`.
6. Run `npm run build`. Exercise mouse, touch, keyboard, reduced motion, long text, and a narrow stage.

Each control declares its default. Numeric inputs are bounded and incoming URLs/backups are sanitized against the same metadata. Components read text with `String(values.title)` and numeric values with `Number(values.radius)`.

Source files in the component folder (`.tsx` and `.css`) are included in the Source tab. The shared `DemoProps` import is rewritten to `./types` for copying. The current six components need React and lucide-react; the spring studies also need motion. The source viewer displays those dependencies. If you add extra shared helpers or packages, include/document those too before presenting the experiment as copyable.

To ask a coding agent to build the next one:

> Add a new Workbench experiment based on `workbench/Inspo/UI Cards/<filename>`. Read workbench/README.md. Create an original implementation in its own experiment folder, credit the reference, expose useful controls, and check the build and relevant interactions.

The Idea notebook exports this structure as a Markdown brief. It does not execute prompts or generated code yet.

## Data and backups

The component library is source-controlled code. Favorites, saved variations, and idea notes are stored separately in `localStorage` under `nc-workbench:v1`.

- Browser data is specific to its origin and browser profile. `localhost` and `127.0.0.1`, different ports, and a deployed domain have separate notebooks.
- Use **Export** in the footer to download a backup. Use **Import** on another browser or domain to restore it.
- Browser storage is not cloud sync. Clearing site data removes local notes and presets.
- A corrupt notebook is not silently overwritten. The warning allows exporting the original bytes before opting into a fresh notebook.
- Full/private storage errors are shown instead of claiming a save worked.
- Share links include control values only, not the rest of the notebook. Anyone with a link can read the values in it.

## Share it publicly

`npm run build` outputs `workbench/dist/`, a portable static site. No API keys, database, or server runtime are required. The inspiration archive is outside `public/`, excluded from the build, and denied by the Vite development server.

The lab is deployed at **https://nickcollins-lab.vercel.app/** on the Vercel project `nickcollins-lab`. Its custom domain **lab.nickcollins.co** is assigned in Vercel and connected through Cloudflare DNS. The app loads at the root; `/lab/` remains available for older links.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the exact DNS record, project details, and update procedure. Run `npm run deploy:prepare` to build and package a new release. Production updates currently use the Vercel upload/deployment API; Git pushes do not automatically publish this app.

## Project map

```text
src/App.tsx                    Navigation, library, local notebook state
src/components/ExperimentView  Preview, controls, source, saved variations
src/components/IdeaNotebook   Notes and build-brief exports
src/components/Stage          Experiment rendering + error boundary
src/lib/registry.ts           Component discovery, defaults, value validation
src/lib/storage.ts            Versioned backups, import, download, share URLs
src/lib/types.ts              Experiment and notebook contracts
src/experiments/              The actual collection
scripts/new-component.mjs     Scaffolder
tests/workbench.spec.ts       End-to-end tests
Inspo/                       Your original reference archive
```

Fonts are bundled locally. No analytics, AI service, or font CDN is called by the app. Reference links open their respective sites when clicked.

Theme colors live in the `:root` and `[data-theme="dark"]` tokens in `src/styles.css`. The accent is `#0011ff` in light mode and `#ffee00` in dark mode, with matching text, focus, and selection colors. Theme preference is stored separately as `nc-workbench:theme`; notebook exports do not include it. This is the lab's own preference, not synchronization with Framer's theme component. The experiment palettes remain editable independently from the workspace theme.

See [ROADMAP.md](./ROADMAP.md) for the rough build plan and next experiments.
