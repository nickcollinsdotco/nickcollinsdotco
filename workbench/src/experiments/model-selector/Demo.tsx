import { useId, useState, type CSSProperties } from "react";
import { ArrowRight, Check, Command, Feather, Zap } from "lucide-react";
import type { DemoProps } from "../../lib/types";
import "./styles.css";
const models = [
  {
    name: "Swift",
    description: "Low-latency responses.",
    icon: Zap,
    tag: "Fast",
  },
  {
    name: "Sonnet",
    description: "Writing, code, and analysis.",
    icon: Feather,
    tag: "Balanced",
  },
  {
    name: "Deep",
    description: "Complex reasoning tasks.",
    icon: Command,
    tag: "Reasoning",
  },
];
export default function ModelSelector({ values }: DemoProps) {
  const id = useId();
  const [selected, setSelected] = useState("Sonnet");
  const [routed, setRouted] = useState(false);
  return (
    <div
      className="model-demo"
      style={
        {
          "--signal": values.accent,
          borderRadius: Number(values.radius),
        } as CSSProperties
      }
    >
      <div className="model-eyebrow">
        <span /> MODEL ROUTER <span>01—03</span>
      </div>
      <h3>{String(values.title)}</h3>
      <p>Select a model for this task.</p>
      <fieldset>
        <legend className="model-sr">Choose a model</legend>
        {models.map(({ name, description, icon: Icon, tag }) => (
          <label key={name} className={selected === name ? "selected" : ""}>
            <input
              type="radio"
              name={id}
              value={name}
              checked={selected === name}
              onChange={() => {
                setSelected(name);
                setRouted(false);
              }}
            />
            <span className="model-icon">
              <Icon size={18} />
            </span>
            <span className="model-info">
              <b>
                {name}
                <small>{tag}</small>
              </b>
              {values.details && <span>{description}</span>}
            </span>
            <span className="model-check">
              {selected === name && <Check size={11} />}
            </span>
          </label>
        ))}
      </fieldset>
      <button className="model-submit" onClick={() => setRouted(true)}>
        {routed ? (
          <>
            Task routed to {selected}
            <Check size={14} />
          </>
        ) : (
          <>
            Continue with {selected}
            <ArrowRight size={14} />
          </>
        )}
      </button>
      <span className="model-note" role="status">
        {routed
          ? "Sample task ready. Choose another model to try again."
          : "Demo models · no API requests"}
      </span>
    </div>
  );
}
