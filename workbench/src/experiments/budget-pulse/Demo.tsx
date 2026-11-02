import { useState, type CSSProperties } from "react";
import { ArrowUpRight, Cpu, SlidersHorizontal } from "lucide-react";
import type { DemoProps } from "../../lib/types";
import "./styles.css";
export default function BudgetPulse({ values, reducedMotion }: DemoProps) {
  const [period, setPeriod] = useState("Week");
  const budget = Number(values.budget);
  const total = period === "Day" ? 24 : period === "Week" ? 160 : 640;
  return (
    <div
      className="budget-demo"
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
          <Cpu size={14} />
          {String(values.title)}
        </span>
        <SlidersHorizontal size={14} />
      </header>
      <div className="budget-period">
        {["Day", "Week", "Month"].map((p) => (
          <button
            key={p}
            aria-pressed={p === period}
            onClick={() => setPeriod(p)}
          >
            {p}
          </button>
        ))}
      </div>
      <div className="budget-amount">
        <span>${((total * budget) / 100).toFixed(2)}</span>
        <small>of ${total.toFixed(2)}</small>
      </div>
      <div className="budget-caption">
        <span>Usage this {period.toLowerCase()}</span>
        <span>
          <i /> {budget > 85 ? "Near limit" : "Within budget"}
        </span>
      </div>
      <div
        className="budget-meter"
        role="meter"
        aria-label="Budget used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={budget}
      >
        {Array.from({ length: 40 }, (_, i) => (
          <i
            key={i}
            style={{
              background: i < budget / 2.5 ? "var(--signal)" : undefined,
              opacity: i < budget / 2.5 ? 0.45 + i / 75 : 1,
            }}
          />
        ))}
      </div>
      <div className="budget-ticks">
        <span>0%</span>
        <span>50%</span>
        <span>100%</span>
      </div>
      <div className="budget-breakdown">
        {[
          ["Research", 0.53],
          ["Build", 0.32],
          ["Review", 0.15],
        ].map(([label, n]) => (
          <div key={label}>
            <span>{label}</span>
            <div>
              <i style={{ width: `${Number(n) * 100}%` }} />
            </div>
            <b>${(((total * budget) / 100) * Number(n)).toFixed(2)}</b>
          </div>
        ))}
      </div>
      <footer>
        <span>
          <i /> All systems in balance
        </span>
        <ArrowUpRight size={15} />
      </footer>
    </div>
  );
}
