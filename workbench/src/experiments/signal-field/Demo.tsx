import { useState, type CSSProperties } from "react";
import { Activity, ArrowUpRight } from "lucide-react";
import type { DemoProps } from "../../lib/types";
import "./styles.css";
const signals = Array.from({ length: 28 }, (_, i) =>
  Math.round(20 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.3)) * 80),
);
export default function SignalField({ values, reducedMotion }: DemoProps) {
  const [selected, setSelected] = useState(21);
  const [hover, setHover] = useState<number | null>(null);
  const active = hover ?? selected;
  const amount = Math.round((signals[active] * Number(values.amplitude)) / 10);
  return (
    <div
      className="signal-demo"
      data-reduced={reducedMotion}
      style={
        {
          "--signal": values.accent,
          borderRadius: Number(values.radius),
        } as CSSProperties
      }
    >
      <header>
        <span>
          <Activity size={14} />
          {String(values.title)}
        </span>
        <span className="signal-badge">28 days</span>
      </header>
      <div className="signal-number">
        {(amount * 13).toLocaleString()}
        <span>
          <ArrowUpRight size={11} /> 18.6%
        </span>
      </div>
      <p>
        events processed <span>· Nov {active + 1}</span>
      </p>
      <div
        className="signal-chart"
        aria-label="Daily events"
        onPointerLeave={() => setHover(null)}
      >
        {signals.map((n, i) => (
          <button
            key={i}
            aria-label={`November ${i + 1}: ${Math.round((n * Number(values.amplitude)) / 10) * 13} events`}
            aria-pressed={selected === i}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            onPointerEnter={() => setHover(i)}
            onClick={() => setSelected(i)}
          >
            <i
              style={{
                height: `${(n * Number(values.amplitude)) / 100}%`,
                opacity: active === i ? 1 : 0.35 + (i % 4) / 10,
              }}
            />
          </button>
        ))}
      </div>
      <div className="signal-axis">
        <span>NOV 01</span>
        <span>NOV 14</span>
        <span>NOV 28</span>
      </div>
      <div className="signal-summary">
        <div>
          <span>Success rate</span>
          <b>
            99.8<small>%</small>
          </b>
        </div>
        <div>
          <span>Avg. latency</span>
          <b>
            124<small>ms</small>
          </b>
        </div>
        <div>
          <span>Uptime</span>
          <b>
            28<small>days</small>
          </b>
        </div>
      </div>
      <footer>
        <i /> Healthy signal <span>All times in UTC</span>
      </footer>
    </div>
  );
}
