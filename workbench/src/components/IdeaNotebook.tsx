import { useState } from "react";
import {
  ArrowUpRight,
  Copy,
  Download,
  Lightbulb,
  Plus,
  Trash2,
} from "lucide-react";
import type { Idea, Notebook } from "../lib/types";
import { download } from "../lib/storage";
import Modal from "./Modal";
const promptFor = (idea: Idea) =>
  `# ${idea.title}\n\n## Brief\n${idea.brief}\n\n## Reference\n${idea.reference || "No reference yet."}\n\n## Build contract\nCreate an original React + TypeScript experiment in workbench/src/experiments/<slug>/. Follow workbench/README.md and the existing meta.ts / Demo.tsx / styles.css structure. Expose meaningful controls, use scoped CSS, respect reduced motion, support keyboard input, and credit the inspiration. Use sample data and no API calls. Run npm run build and relevant Playwright checks.\n\n## Exploration\nPropose three distinct interaction directions first. Build the selected direction, then record what changed and why.\n`;
export default function IdeaNotebook({
  notebook,
  commit,
  copy,
  notify,
}: {
  notebook: Notebook;
  commit: (n: Notebook) => boolean;
  copy: (s: string) => Promise<void>;
  notify: (s: string) => void;
}) {
  const [edit, setEdit] = useState<Idea | null>(null);
  const [remove, setRemove] = useState<Idea | null>(null);
  const create = () =>
    setEdit({
      id: crypto.randomUUID(),
      title: "",
      brief: "",
      reference: "",
      status: "Idea",
      createdAt: new Date().toISOString(),
    });
  return (
    <main className="collection-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">NOTES & BUILD BRIEFS</span>
          <h1>
            Idea notebook<span className="accent-period">.</span>
          </h1>
          <p>
            Describe an interaction. Save a reference. Export a build brief.
          </p>
        </div>
        <button className="button primary" onClick={create}>
          <Plus size={15} /> Capture an idea
        </button>
      </div>
      <div className="notebook-note">
        <Lightbulb size={17} />
        <p>
          Describe the interaction, collect a reference, then export a brief for
          your coding agent. Ideas are saved in this browser.
        </p>
        <span>LOCAL NOTEBOOK</span>
      </div>
      {notebook.ideas.length ? (
        <div className="ideas-grid">
          {notebook.ideas.map((idea) => (
            <article className="idea-card" key={idea.id}>
              <div className="idea-card-top">
                <span
                  className={`idea-status status-${idea.status.toLowerCase()}`}
                >
                  {idea.status}
                </span>
                <button
                  className="icon-button"
                  aria-label={`Delete ${idea.title}`}
                  onClick={() => setRemove(idea)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <h2>{idea.title}</h2>
              <p>{idea.brief}</p>
              {idea.reference && (
                <span className="idea-reference">{idea.reference}</span>
              )}
              <footer>
                <button className="text-button" onClick={() => setEdit(idea)}>
                  Edit idea <ArrowUpRight size={12} />
                </button>
                <button
                  className="icon-button"
                  aria-label={`Copy brief for ${idea.title}`}
                  onClick={() => copy(promptFor(idea))}
                >
                  <Copy size={14} />
                </button>
                <button
                  className="icon-button"
                  aria-label={`Download brief for ${idea.title}`}
                  onClick={() =>
                    download(
                      `${idea.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.md`,
                      promptFor(idea),
                    )
                  }
                >
                  <Download size={14} />
                </button>
              </footer>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Lightbulb size={28} />
          <h2>What do you want to try?</h2>
          <p>
            Try “a tiny agent activity card with a scrubbable timeline”
            <br />
            or “a selection list that feels like turning a dial.”
          </p>
          <button className="button" onClick={create}>
            Capture your first idea <Plus size={14} />
          </button>
        </div>
      )}
      {edit && (
        <Modal
          title={
            notebook.ideas.some((i) => i.id === edit.id)
              ? "Edit idea"
              : "New idea"
          }
          onClose={() => setEdit(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!edit.title.trim() || !edit.brief.trim()) return;
              const idea = {
                ...edit,
                title: edit.title.trim(),
                brief: edit.brief.trim(),
              };
              const exists = notebook.ideas.some((i) => i.id === edit.id);
              if (
                commit({
                  ...notebook,
                  ideas: exists
                    ? notebook.ideas.map((i) => (i.id === idea.id ? idea : i))
                    : [idea, ...notebook.ideas],
                })
              ) {
                setEdit(null);
                notify("Idea saved in this browser");
              }
            }}
          >
            <label className="field-label" htmlFor="idea-title">
              Give it a name
            </label>
            <input
              id="idea-title"
              autoFocus
              required
              maxLength={120}
              placeholder="A tiny agent activity card"
              value={edit.title}
              onChange={(e) => setEdit({ ...edit, title: e.target.value })}
            />
            <label className="field-label" htmlFor="idea-brief">
              What should it do and feel like?
            </label>
            <textarea
              id="idea-brief"
              required
              maxLength={10000}
              rows={5}
              placeholder="When I hover a day, reveal its activity. Quiet, precise, with a subtle spring…"
              value={edit.brief}
              onChange={(e) => setEdit({ ...edit, brief: e.target.value })}
            />
            <label className="field-label" htmlFor="idea-ref">
              Reference link or local file path
            </label>
            <input
              id="idea-ref"
              maxLength={2000}
              placeholder="https://… or workbench/Inspo/…"
              value={edit.reference}
              onChange={(e) => setEdit({ ...edit, reference: e.target.value })}
            />
            <label className="field-label" htmlFor="idea-status">
              Status
            </label>
            <select
              id="idea-status"
              value={edit.status}
              onChange={(e) =>
                setEdit({ ...edit, status: e.target.value as Idea["status"] })
              }
            >
              {["Idea", "Exploring", "Built"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <div className="form-actions">
              <span>Stored only in this browser</span>
              <button className="button primary" type="submit">
                Save idea
              </button>
            </div>
          </form>
        </Modal>
      )}
      {remove && (
        <Modal title="Delete this idea?" onClose={() => setRemove(null)}>
          <p>“{remove.title}” will be removed from this browser’s notebook.</p>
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
                    ideas: notebook.ideas.filter((i) => i.id !== remove.id),
                  })
                ) {
                  setRemove(null);
                  notify("Idea deleted");
                }
              }}
            >
              Delete idea
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
