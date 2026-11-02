import { useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Code2,
  Copy,
  Download,
  Maximize2,
  Monitor,
  RotateCcw,
  Share2,
  Smartphone,
  SlidersHorizontal,
} from "lucide-react";
import type { Experiment, Notebook, Preset, Values } from "../lib/types";
import { defaultsFor, sourcesFor } from "../lib/registry";
import { download, shareUrl } from "../lib/storage";
import Stage from "./Stage";
import Controls from "./Controls";
import Modal from "./Modal";
export default function ExperimentView({
  experiment,
  initialValues,
  presentation,
  notebook,
  reducedMotion,
  onSave,
  notify,
  copy,
  themeControl,
}: {
  experiment: Experiment;
  initialValues: Values;
  presentation: boolean;
  notebook: Notebook;
  reducedMotion: boolean;
  onSave: (preset: Preset) => boolean;
  notify: (text: string) => void;
  copy: (value: string) => Promise<void>;
  themeControl: ReactNode;
}) {
  const [values, setValues] = useState(initialValues);
  const [run, setRun] = useState(0);
  const [tab, setTab] = useState("Preview");
  const [narrow, setNarrow] = useState(false);
  const [background, setBackground] = useState("Default");
  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState("");
  const [file, setFile] = useState("Demo.tsx");
  const files = sourcesFor(experiment.id);
  const source = files.find((f) => f.name === file) ?? files[0];
  const presets = notebook.presets.filter(
    (p) => p.experimentId === experiment.id,
  );
  const usage = `import Demo from './Demo';\n\nexport default function Example() {\n  return <Demo\n    values={${JSON.stringify(values, null, 2).split("\n").join("\n    ")}}\n    reducedMotion={false}\n  />;\n}\n`;
  if (presentation)
    return (
      <main className="presentation">
        <div className="presentation-bar">
          <a
            href={`#/component/${experiment.id}?v=${encodeURIComponent(JSON.stringify(values))}`}
          >
            <ArrowLeft size={15} /> Back to workbench
          </a>
          <span>
            {experiment.title} <small> / Nick Collins</small>
          </span>
          {themeControl}
          <button
            className="icon-button"
            aria-label="Replay experiment"
            onClick={() => setRun(run + 1)}
          >
            <RotateCcw size={16} />
          </button>
        </div>
        <Stage
          experiment={experiment}
          values={values}
          reducedMotion={reducedMotion}
          run={run}
        />
        <p className="presentation-caption">{experiment.hint}</p>
      </main>
    );
  return (
    <main className="detail-page">
      <a className="back-link" href="#/">
        <ArrowLeft size={14} /> All experiments
      </a>
      <div className="detail-heading">
        <div>
          <span className="eyebrow">
            {experiment.category} <span>/</span> INTERACTION STUDY
          </span>
          <h1>{experiment.title}</h1>
          <p>{experiment.description}</p>
        </div>
        <div className="detail-actions">
          <button
            className="button"
            onClick={() => copy(shareUrl(experiment.id, values))}
          >
            <Share2 size={14} /> Copy link
          </button>
          <button
            className="button primary"
            onClick={() => {
              setName(`${experiment.title} ${presets.length + 1}`);
              setSaveOpen(true);
            }}
          >
            <Bookmark size={14} /> Save variation
          </button>
        </div>
      </div>
      <div className="playground">
        <section className="preview-panel">
          <div className="preview-toolbar">
            <div className="tabs" aria-label="Experiment view">
              {["Preview", "Source"].map((t) => (
                <button
                  key={t}
                  aria-pressed={tab === t}
                  onClick={() => setTab(t)}
                >
                  {t === "Preview" ? (
                    <Monitor size={13} />
                  ) : (
                    <Code2 size={13} />
                  )}{" "}
                  {t}
                </button>
              ))}
            </div>
            <div className="toolbar-actions">
              {tab === "Preview" && (
                <>
                  <button
                    className="icon-button"
                    aria-label={narrow ? "Use wide stage" : "Use narrow stage"}
                    aria-pressed={narrow}
                    onClick={() => setNarrow(!narrow)}
                  >
                    {narrow ? <Smartphone size={15} /> : <Monitor size={15} />}
                  </button>
                  <button
                    className="icon-button"
                    aria-label="Replay experiment"
                    onClick={() => setRun(run + 1)}
                  >
                    <RotateCcw size={15} />
                  </button>
                  <a
                    className="icon-button"
                    aria-label="Presentation mode"
                    href={`#/stage/${experiment.id}?v=${encodeURIComponent(JSON.stringify(values))}`}
                  >
                    <Maximize2 size={15} />
                  </a>
                </>
              )}
            </div>
          </div>
          {tab === "Preview" ? (
            <>
              <div
                className={`stage-surround background-${background.toLowerCase()}`}
              >
                <Stage
                  experiment={experiment}
                  values={values}
                  reducedMotion={reducedMotion}
                  run={run}
                  className={narrow ? "narrow" : ""}
                />
                <span className="stage-size">
                  {narrow ? "360 PX" : "FLUID CANVAS"}
                </span>
              </div>
              <div className="stage-footer">
                <span>
                  <span className="status-dot" /> {experiment.hint}
                </span>
                <select
                  aria-label="Stage background"
                  value={background}
                  onChange={(e) => setBackground(e.target.value)}
                >
                  {["Default", "Light", "Dark", "Grid"].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <div className="source-panel">
              <div className="source-files">
                {[...files.map((f) => f.name), "Usage.tsx"].map((f) => (
                  <button
                    className={file === f ? "active" : ""}
                    key={f}
                    onClick={() => setFile(f)}
                  >
                    {f}
                  </button>
                ))}
                <button
                  className="icon-button"
                  aria-label="Copy source file"
                  onClick={() =>
                    copy(file === "Usage.tsx" ? usage : source.content)
                  }
                >
                  <Copy size={14} />
                </button>
                <button
                  className="icon-button"
                  aria-label="Download source file"
                  onClick={() =>
                    download(
                      file === "Usage.tsx" ? "Usage.tsx" : source.name,
                      file === "Usage.tsx" ? usage : source.content,
                    )
                  }
                >
                  <Download size={14} />
                </button>
              </div>
              <pre>
                <code>{file === "Usage.tsx" ? usage : source.content}</code>
              </pre>
              <p>
                Copy Demo.tsx, styles.css and types.ts into one folder.
                Dependencies: React, lucide-react
                {["card-stack", "magnetic-action"].includes(experiment.id)
                  ? ", motion"
                  : ""}
                .
              </p>
            </div>
          )}
        </section>
        <aside className="inspector">
          <header>
            <span>
              <SlidersHorizontal size={14} /> Properties
            </span>
            <button
              className="text-button"
              onClick={() => {
                setValues(defaultsFor(experiment));
                setRun(run + 1);
                notify("Defaults restored");
              }}
            >
              Reset
            </button>
          </header>
          <Controls
            experiment={experiment}
            values={values}
            onChange={setValues}
          />
          <div className="inspector-bottom">
            <span className="eyebrow">SAVED VARIATIONS</span>
            {presets.length ? (
              <select
                aria-label="Load saved variation"
                defaultValue=""
                onChange={(e) => {
                  const p = presets.find((p) => p.id === e.target.value);
                  if (p) {
                    setValues(p.values);
                    setRun(run + 1);
                    notify(`Loaded ${p.name}`);
                  }
                  e.target.value = "";
                }}
              >
                <option value="" disabled>
                  Load a variation…
                </option>
                {presets.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            ) : (
              <p>No saved variations for this experiment.</p>
            )}
            <small>Saved in this browser. Use Export below for a backup.</small>
          </div>
        </aside>
      </div>
      <div className="detail-notes">
        <div className="tags">
          {experiment.tags.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <div className="credit">
          <span>Inspired by</span>
          <a href={experiment.inspiration.url} target="_blank" rel="noreferrer">
            {experiment.inspiration.name}
            <ArrowUpRight size={13} />
          </a>
        </div>
      </div>
      {saveOpen && (
        <Modal title="Save variation" onClose={() => setSaveOpen(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              if (
                onSave({
                  id: crypto.randomUUID(),
                  experimentId: experiment.id,
                  name: name.trim(),
                  values: { ...values },
                  createdAt: new Date().toISOString(),
                })
              ) {
                setSaveOpen(false);
                notify("Variation saved in this browser");
              }
            }}
          >
            <label className="field-label" htmlFor="preset-name">
              Name your variation
            </label>
            <input
              id="preset-name"
              autoFocus
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <p className="form-note">
              Saves the current controls. Use Copy link to share these settings,
              or export your notebook for a backup.
            </p>
            <button className="button primary" type="submit">
              <Bookmark size={14} /> Save variation
            </button>
          </form>
        </Modal>
      )}
    </main>
  );
}
