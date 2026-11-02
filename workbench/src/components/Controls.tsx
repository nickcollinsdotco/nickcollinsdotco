import type { Experiment, Values } from "../lib/types";
export default function Controls({
  experiment,
  values,
  onChange,
}: {
  experiment: Experiment;
  values: Values;
  onChange: (values: Values) => void;
}) {
  return (
    <div className="controls">
      {experiment.controls.map((c) => (
        <div className={`control control-${c.type}`} key={c.key}>
          <label htmlFor={`control-${c.key}`}>{c.label}</label>
          {c.type === "range" ? (
            <>
              <output htmlFor={`control-${c.key}`}>
                {values[c.key]}
                {c.unit}
              </output>
              <input
                id={`control-${c.key}`}
                type="range"
                min={c.min}
                max={c.max}
                step={c.step ?? 1}
                value={Number(values[c.key])}
                onChange={(e) =>
                  onChange({ ...values, [c.key]: Number(e.target.value) })
                }
              />
              <div className="range-labels">
                <span>
                  {c.min}
                  {c.unit}
                </span>
                <span>
                  {c.max}
                  {c.unit}
                </span>
              </div>
            </>
          ) : c.type === "color" ? (
            <div className="color-input">
              <input
                id={`control-${c.key}`}
                type="color"
                value={String(values[c.key])}
                onChange={(e) =>
                  onChange({ ...values, [c.key]: e.target.value })
                }
              />
              <span>{String(values[c.key]).toUpperCase()}</span>
            </div>
          ) : c.type === "toggle" ? (
            <input
              id={`control-${c.key}`}
              type="checkbox"
              role="switch"
              checked={Boolean(values[c.key])}
              onChange={(e) =>
                onChange({ ...values, [c.key]: e.target.checked })
              }
            />
          ) : c.type === "select" ? (
            <select
              id={`control-${c.key}`}
              value={String(values[c.key])}
              onChange={(e) => onChange({ ...values, [c.key]: e.target.value })}
            >
              {c.options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          ) : (
            <textarea
              id={`control-${c.key}`}
              maxLength={160}
              rows={2}
              value={String(values[c.key])}
              onChange={(e) => onChange({ ...values, [c.key]: e.target.value })}
            />
          )}
        </div>
      ))}
    </div>
  );
}
