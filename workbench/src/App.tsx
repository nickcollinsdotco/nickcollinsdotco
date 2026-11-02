import { useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpRight,
  Bookmark,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FolderHeart,
  Lightbulb,
  Menu,
  Plus,
  Search,
  Settings2,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useReducedMotion } from "motion/react";
import type { Notebook, Preset } from "./lib/types";
import { defaultsFor, experiments, sanitizeValues } from "./lib/registry";
import {
  download,
  emptyNotebook,
  mergeNotebooks,
  readNotebook,
  shareUrl,
  storageKey,
  validateNotebook,
} from "./lib/storage";
import Stage from "./components/Stage";
import ExperimentView from "./components/ExperimentView";
import IdeaNotebook from "./components/IdeaNotebook";
import Modal from "./components/Modal";
import ThemeToggle from "./components/ThemeToggle";
import { useTheme } from "./lib/theme";

const references = [
  {
    name: "Yuri Gokoryan",
    kind: "UI CARDS",
    url: "https://x.com/yurygok",
    description:
      "Dense, thoughtful instruments. One expressive detail, surrounded by precision.",
    mark: "yg",
    color: "green",
  },
  {
    name: "React Bits",
    kind: "PLAY & EXPRESSION",
    url: "https://reactbits.dev/",
    description:
      "An invitation to try things. Text, motion and interactive surfaces with personality.",
    mark: "Rb",
    color: "purple",
  },
  {
    name: "Nexvyn UI",
    kind: "INTERACTION CRAFT",
    url: "https://ui.nexvyn.dev/components",
    description:
      "Small interactions that reward attention. A reference for polish and restraint.",
    mark: "N/",
    color: "peach",
  },
  {
    name: "DialKit",
    kind: "LIVE TUNING",
    url: "https://www.dialkit.dev/",
    description:
      "Shape an interface by feel. Explore controls and save the combinations that work.",
    mark: "◎",
    color: "green",
  },
  {
    name: "21st.dev",
    kind: "DISCOVERY",
    url: "https://21st.dev/community/components",
    description:
      "A broad collection to spark directions and explore component patterns.",
    mark: "21",
    color: "purple",
  },
  {
    name: "TypeUI",
    kind: "FOUNDATIONS",
    url: "https://www.typeui.sh/ui-foundations/configurator",
    description:
      "Tune typography and the quieter foundations that make an interface hang together.",
    mark: "Aa",
    color: "peach",
  },
];
function useHash() {
  const [hash, setHash] = useState(location.hash || "#/");
  useEffect(() => {
    const change = () => setHash(location.hash || "#/");
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  return hash;
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const themeControl = <ThemeToggle theme={theme} onToggle={toggleTheme} />;
  const [initial] = useState(() => {
    try {
      return { notebook: readNotebook(), warning: "" };
    } catch {
      return {
        notebook: structuredClone(emptyNotebook),
        warning:
          "The saved notebook could not be read. Export the existing data before saving new changes.",
      };
    }
  });
  const [notebook, setNotebook] = useState<Notebook>(initial.notebook);
  const [warning, setWarning] = useState(initial.warning);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [menu, setMenu] = useState(false);
  const [add, setAdd] = useState(false);
  const [help, setHelp] = useState(false);
  const [motionOff, setMotionOff] = useState(false);
  const [remove, setRemove] = useState<Preset | null>(null);
  const [clipboardFallback, setClipboardFallback] = useState<string | null>(
    null,
  );
  const hash = useHash();
  const path = hash.split("?")[0].split("/");
  const view = path[1] || "library";
  const id = path[2];
  const experiment = experiments.find((e) => e.id === id);
  const systemReduced = useReducedMotion();
  const reducedMotion = !!systemReduced || motionOff;
  const searchRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const notify = (message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3500);
  };
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );
  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
  }, [hash]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !document.querySelector("dialog[open]") &&
        !(
          e.target instanceof HTMLElement &&
          e.target.closest("input,textarea,select,[contenteditable]")
        )
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  useEffect(() => {
    const handler = (event: StorageEvent) => {
      if (event.key === storageKey) {
        try {
          setNotebook(readNotebook());
          setWarning("");
        } catch {
          setWarning(
            "The notebook changed in another tab but could not be read. Export a backup before saving.",
          );
        }
      }
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);
  const commit = (next: Notebook) => {
    if (warning) {
      notify("Resolve the notebook warning before saving.");
      return false;
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setNotebook(next);
      return true;
    } catch {
      notify(
        "Browser storage is unavailable or full. Export a backup to keep your work.",
      );
      return false;
    }
  };
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      notify("Copied to clipboard");
    } catch {
      setClipboardFallback(value);
    }
  };
  const favorite = (id: string) =>
    commit({
      ...notebook,
      favorites: !notebook.favorites.includes(id)
        ? [...notebook.favorites, id]
        : notebook.favorites.filter((x) => x !== id),
    });
  const exportNotebook = () => {
    try {
      const raw = localStorage.getItem(storageKey);
      download(
        `workbench-${new Date().toISOString().slice(0, 10)}.json`,
        warning && raw ? raw : JSON.stringify(notebook, null, 2),
        "application/json",
      );
      notify("Notebook backup downloaded");
    } catch {
      download(
        "workbench-backup.json",
        JSON.stringify(notebook, null, 2),
        "application/json",
      );
    }
  };
  let routeValues = experiment ? defaultsFor(experiment) : {};
  if (experiment) {
    try {
      const raw = new URLSearchParams(hash.split("?")[1] || "").get("v");
      if (raw) routeValues = sanitizeValues(experiment, JSON.parse(raw));
    } catch {
      /* malformed share values fall back to defaults */
    }
  }
  const activeCollection = [
    "saved",
    "favorites",
    "ideas",
    "references",
  ].includes(view)
    ? view
    : "library";
  const filtered = experiments.filter(
    (e) =>
      (view !== "favorites" || notebook.favorites.includes(e.id)) &&
      (category === "All" || e.category === category) &&
      `${e.title} ${e.description} ${e.tags.join(" ")}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const detailProps = experiment
    ? {
        experiment,
        initialValues: routeValues,
        presentation: view === "stage",
        notebook,
        reducedMotion,
        onSave: (p: Preset) =>
          commit({ ...notebook, presets: [p, ...notebook.presets] }),
        notify,
        copy,
      }
    : null;
  const nav = (target: string) => {
    location.hash = target;
    setQuery("");
    setCategory("All");
    setMenu(false);
  };
  if (view === "stage" && detailProps)
    return (
      <>
        <ExperimentView
          key={hash}
          {...detailProps}
          themeControl={themeControl}
        />
      </>
    );
  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-inner">
          <a
            className="brand"
            href="#/"
            onClick={() => {
              setQuery("");
              setCategory("All");
            }}
          >
            <span className="brand-name">Nick Collins</span>
            <span className="brand-slash" aria-hidden="true">
              /
            </span>
            <span className="brand-lab">Lab</span>
          </a>
          <nav
            className={"main-nav " + (menu ? "is-open" : "")}
            aria-label="Main navigation"
            id="main-navigation"
          >
            {[
              {
                key: "library",
                label: "All experiments",
                short: "Experiments",
                count: experiments.length,
              },
              {
                key: "favorites",
                label: "Favorites",
                short: "Favorites",
                count: notebook.favorites.length,
              },
              {
                key: "saved",
                label: "Saved variations",
                short: "Variations",
                count: notebook.presets.length,
              },
              {
                key: "ideas",
                label: "Idea notebook",
                short: "Notebook",
                count: notebook.ideas.length,
              },
            ].map(({ key, label, short, count }) => (
              <button
                key={key}
                aria-label={`${label} ${count}`}
                className={activeCollection === key ? "active" : ""}
                onClick={() => nav(key === "library" ? "#/" : "#/" + key)}
                aria-current={activeCollection === key ? "page" : undefined}
              >
                {short} <span className="nav-count">{count}</span>
              </button>
            ))}
          </nav>
          <div className="header-actions">
            {themeControl}
            <button
              className="mobile-menu icon-button"
              aria-label="Toggle navigation"
              aria-controls="main-navigation"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>
      <div className="app-main" id="main-content" tabIndex={-1}>
        {warning && (
          <div className="storage-warning" role="alert">
            {warning}
            <button onClick={exportNotebook}>Export existing data</button>
            <button
              onClick={() => {
                setWarning("");
                notify(
                  "Saving enabled. The next save will replace unreadable browser data.",
                );
              }}
            >
              Start a fresh notebook
            </button>
          </div>
        )}
        {view === "component" ? (
          detailProps ? (
            <ExperimentView
              key={hash}
              {...detailProps}
              themeControl={themeControl}
            />
          ) : (
            <main className="empty-state">
              <h1>That experiment isn’t here.</h1>
              <p>The link may refer to a component that has moved.</p>
              <a className="button" href="#/">
                Back to the library
              </a>
            </main>
          )
        ) : view === "ideas" ? (
          <IdeaNotebook
            notebook={notebook}
            commit={commit}
            copy={copy}
            notify={notify}
          />
        ) : view === "references" ? (
          <main className="collection-page">
            <div className="page-heading">
              <div>
                <span className="eyebrow">REFERENCE LIBRARY</span>
                <h1>
                  Inspiration shelf<span className="accent-period">.</span>
                </h1>
                <p>References behind the collection.</p>
              </div>
            </div>
            <div className="reference-grid">
              {references.map((r) => (
                <a
                  className="reference-card"
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  key={r.name}
                >
                  <div className={`reference-mark ${r.color}`}>
                    {r.mark}
                    <ArrowUpRight size={18} />
                  </div>
                  <span className="eyebrow">{r.kind}</span>
                  <h2>{r.name}</h2>
                  <p>{r.description}</p>
                  <span className="text-link">
                    Explore reference <ExternalLink size={12} />
                  </span>
                </a>
              ))}
            </div>
            <div className="local-reference">
              <FolderHeart size={21} />
              <div>
                <h3>Your local collection</h3>
                <p>
                  Yuri’s saved UI cards and videos live in{" "}
                  <code>workbench/Inspo/UI Cards</code>. Reference a filename in
                  an idea to bring it into a build brief.
                </p>
                <small>The local archive stays out of the public build.</small>
              </div>
            </div>
          </main>
        ) : view === "saved" ? (
          <main className="collection-page">
            <div className="page-heading">
              <div>
                <span className="eyebrow">YOUR COLLECTION</span>
                <h1>
                  Saved variations<span className="accent-period">.</span>
                </h1>
                <p>Saved configurations, ready to revisit or share.</p>
              </div>
              <button className="button" onClick={exportNotebook}>
                <ArrowDownToLine size={14} /> Export notebook
              </button>
            </div>
            {notebook.presets.length ? (
              <div className="experiment-grid">
                {notebook.presets.map((p) => {
                  const e = experiments.find((e) => e.id === p.experimentId)!;
                  return (
                    <article className="experiment-card" key={p.id}>
                      <Stage
                        experiment={e}
                        values={p.values}
                        reducedMotion={reducedMotion}
                      />
                      <div className="card-meta">
                        <a href={shareUrl(e.id, p.values)}>
                          <h2>{p.name}</h2>
                          <span>{e.title}</span>
                        </a>
                        <button
                          className="icon-button"
                          aria-label={`Delete ${p.name}`}
                          onClick={() => setRemove(p)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state">
                <Bookmark size={28} />
                <h2>No saved variations yet.</h2>
                <p>
                  Open an experiment, turn a few dials, and save a variation.
                </p>
                <a className="button" href="#/">
                  Explore the library <ArrowUpRight size={14} />
                </a>
              </div>
            )}
          </main>
        ) : (
          <main className="library-page">
            <div className="library-heading">
              <div>
                <div className="eyebrow">
                  <span className="status-dot" /> NICK COLLINS — COMPONENT LAB
                </div>
                <h1>
                  {view === "favorites" ? "Favorites" : "Interaction studies"}
                  <span className="accent-period">.</span>
                </h1>
                <p>
                  {view === "favorites"
                    ? "Your shortlist of experiments."
                    : "An open collection of components, motion, and interface ideas."}
                </p>
              </div>
              <button className="button primary" onClick={() => setAdd(true)}>
                <Plus size={16} /> New experiment
              </button>
            </div>
            <div className="library-toolbar">
              <div className="category-tabs" aria-label="Component category">
                {["All", "Cards", "Inputs", "Motion", "Typography"].map((c) => (
                  <button
                    key={c}
                    aria-pressed={category === c}
                    onClick={() => setCategory(c)}
                  >
                    {c}
                    {c === "All" && <span>{experiments.length}</span>}
                  </button>
                ))}
              </div>
              <div className="search-box">
                <Search size={14} />
                <input
                  ref={searchRef}
                  aria-label="Search experiments"
                  placeholder="Search experiments…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {query ? (
                  <button
                    className="icon-button"
                    aria-label="Clear search"
                    onClick={() => setQuery("")}
                  >
                    <X size={12} />
                  </button>
                ) : (
                  <kbd>/</kbd>
                )}
              </div>
            </div>
            {filtered.length ? (
              <div className="experiment-grid">
                {filtered.map((e) => (
                  <article className="experiment-card" key={e.id}>
                    <div className="gallery-stage">
                      <span className="card-number">
                        {String(experiments.indexOf(e) + 1).padStart(2, "0")}
                        <span>{e.category}</span>
                      </span>
                      <button
                        className={`favorite-button ${notebook.favorites.includes(e.id) ? "is-favorite" : ""}`}
                        aria-label={`${notebook.favorites.includes(e.id) ? "Unfavorite" : "Favorite"} ${e.title}`}
                        aria-pressed={notebook.favorites.includes(e.id)}
                        onClick={() => favorite(e.id)}
                      >
                        <Star size={13} />
                      </button>
                      <Stage
                        experiment={e}
                        values={defaultsFor(e)}
                        reducedMotion={reducedMotion}
                      />
                    </div>
                    <div className="card-meta">
                      <a href={`#/component/${e.id}`}>
                        <h2>
                          {e.title}
                          <ArrowUpRight size={14} />
                        </h2>
                        <span>{e.description}</span>
                      </a>
                      <a
                        className="open-experiment"
                        aria-label={`Open ${e.title}`}
                        href={`#/component/${e.id}`}
                      >
                        <Settings2 size={14} />
                        <span>Open</span>
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <Search size={25} />
                <h2>
                  {view === "favorites" && !notebook.favorites.length
                    ? "No favorites yet."
                    : "No experiments found."}
                </h2>
                <p>
                  {view === "favorites" && !notebook.favorites.length
                    ? "Star an experiment to add it here."
                    : "Try a different search or explore another category."}
                </p>
                <button
                  className="button"
                  onClick={() => {
                    setQuery("");
                    setCategory("All");
                    if (view === "favorites") nav("#/");
                  }}
                >
                  {view === "favorites"
                    ? "Explore all experiments"
                    : "Clear filters"}
                </button>
              </div>
            )}
            <div className="collection-end">
              <span>
                {filtered.length} / {experiments.length} experiments
              </span>
              <span>
                All previews are interactive <ArrowUpRight size={12} />
              </span>
            </div>
          </main>
        )}
      </div>
      <footer className="site-footer">
        <div className="footer-main">
          <a
            className="footer-signature"
            href="https://www.nickcollins.co"
            target="_blank"
            rel="noreferrer"
          >
            Nick Collins <ArrowUpRight size={14} />
          </a>
          <div className="footer-links">
            <button onClick={() => nav("#/references")}>Inspiration</button>
            <button onClick={() => setHelp(true)}>Adding components</button>
            <button
              className={"motion-button " + (reducedMotion ? "active" : "")}
              onClick={() => setMotionOff(!motionOff)}
              aria-pressed={reducedMotion}
              title={
                systemReduced
                  ? "System reduced motion is enabled"
                  : "Reduce motion"
              }
            >
              <span /> {reducedMotion ? "Reduced motion" : "Motion on"}
            </button>
          </div>
        </div>
        <div className="footer-secondary">
          <span>Favorites, ideas & variations are saved in this browser.</span>
          <div className="backup-tools">
            <button onClick={exportNotebook} title="Export notebook backup">
              <Download size={13} /> Export
            </button>
            <button
              onClick={() => importRef.current?.click()}
              title="Import notebook backup"
            >
              <Upload size={13} /> Import
            </button>
          </div>
        </div>
      </footer>
      <div
        className={`toast ${toast ? "visible" : ""}`}
        role="status"
        aria-live="polite"
      >
        {toast && (
          <>
            <Check size={14} />
            {toast}
          </>
        )}
      </div>
      <input
        ref={importRef}
        type="file"
        accept="application/json,.json"
        hidden
        aria-label="Import notebook"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            if (file.size > 2_000_000)
              throw new Error("Choose a backup smaller than 2 MB.");
            const imported = validateNotebook(JSON.parse(await file.text()));
            if (commit(mergeNotebooks(notebook, imported)))
              notify("Notebook imported. Existing entries were kept.");
          } catch (error) {
            notify(
              error instanceof Error
                ? error.message
                : "Could not import this file.",
            );
          }
          e.target.value = "";
        }}
      />
      {add && (
        <Modal title="New experiment" onClose={() => setAdd(false)}>
          <p className="modal-intro">
            Start with a thought, or bring a working component into the
            collection.
          </p>
          <button
            className="choice-card"
            onClick={() => {
              setAdd(false);
              nav("#/ideas");
            }}
          >
            <Lightbulb size={23} />
            <span>
              <b>Capture an idea</b>
              <small>Describe the interaction and save a reference.</small>
            </span>
            <ArrowUpRight size={17} />
          </button>
          <button
            className="choice-card"
            onClick={() => {
              setAdd(false);
              setHelp(true);
            }}
          >
            <Code2 size={23} />
            <span>
              <b>Add a React component</b>
              <small>
                Create a component folder and it appears in the library.
              </small>
            </span>
            <ArrowUpRight size={17} />
          </button>
          <p className="form-note">
            Idea-to-code generation is on the roadmap. For now, export an idea
            as a brief for your coding agent.
          </p>
        </Modal>
      )}
      {help && (
        <Modal title="Add a component" onClose={() => setHelp(false)}>
          <p>
            From the <code>workbench</code> directory, scaffold a component:
          </p>
          <div className="command-block">
            <code>npm run new -- my-component</code>
            <button
              className="icon-button"
              aria-label="Copy scaffold command"
              onClick={() => copy("npm run new -- my-component")}
            >
              <Copy size={14} />
            </button>
          </div>
          <ol className="how-to">
            <li>
              <b>Make it work.</b>
              <span>Edit Demo.tsx and its scoped styles.css.</span>
            </li>
            <li>
              <b>Give it a few dials.</b>
              <span>Describe the controls and credits in meta.ts.</span>
            </li>
            <li>
              <b>It’s already in the library.</b>
              <span>
                The registry discovers the folder automatically. Run npm run
                build to verify.
              </span>
            </li>
          </ol>
          <p className="form-note">
            Full guide and roadmap: workbench/README.md and
            workbench/ROADMAP.md. No paste-and-run code execution in this
            version.
          </p>
          <button className="button primary" onClick={() => setHelp(false)}>
            Got it <Check size={14} />
          </button>
        </Modal>
      )}
      {remove && (
        <Modal title="Delete this variation?" onClose={() => setRemove(null)}>
          <p>Remove “{remove.name}” from this browser’s saved variations?</p>
          <div className="form-actions">
            <button className="button" onClick={() => setRemove(null)}>
              Keep it
            </button>
            <button
              className="button danger"
              onClick={() => {
                if (
                  commit({
                    ...notebook,
                    presets: notebook.presets.filter((p) => p.id !== remove.id),
                  })
                ) {
                  setRemove(null);
                  notify("Variation deleted");
                }
              }}
            >
              Delete variation
            </button>
          </div>
        </Modal>
      )}
      {clipboardFallback && (
        <Modal
          title="Copy this text"
          onClose={() => setClipboardFallback(null)}
        >
          <p>
            Your browser couldn’t access the clipboard. Select and copy the text
            below.
          </p>
          <textarea
            readOnly
            rows={6}
            value={clipboardFallback}
            onFocus={(e) => e.target.select()}
            autoFocus
          />
          <button className="button" onClick={() => setClipboardFallback(null)}>
            Done
          </button>
        </Modal>
      )}
    </div>
  );
}
