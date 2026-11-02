import { useState, type CSSProperties } from "react";
import { motion, useSpring } from "motion/react";
import { ArrowUpRight, Check, Plus } from "lucide-react";
import type { DemoProps } from "../../lib/types";
import "./styles.css";
export default function MagneticAction({ values, reducedMotion }: DemoProps) {
  const x = useSpring(0, { stiffness: 250, damping: 18 });
  const y = useSpring(0, { stiffness: 250, damping: 18 });
  const [done, setDone] = useState(false);
  return (
    <div
      className="magnetic-demo"
      style={{ "--signal": values.accent } as CSSProperties}
    >
      <div className="magnetic-orbit" aria-hidden="true">
        <Plus />
        <Plus />
        <Plus />
        <Plus />
      </div>
      <div
        className="magnetic-field"
        onPointerMove={(e) => {
          if (reducedMotion || e.pointerType !== "mouse") return;
          const b = e.currentTarget.getBoundingClientRect();
          x.set(
            ((e.clientX - b.left) / b.width - 0.5) *
              Number(values.strength) *
              2,
          );
          y.set(
            ((e.clientY - b.top) / b.height - 0.5) *
              Number(values.strength) *
              2,
          );
        }}
        onPointerLeave={() => {
          x.set(0);
          y.set(0);
        }}
      >
        <motion.button
          style={{
            x: reducedMotion ? 0 : x,
            y: reducedMotion ? 0 : y,
            borderRadius: Number(values.radius),
          }}
          onClick={() => setDone(!done)}
          aria-pressed={done}
        >
          {done ? (
            <Check size={17} />
          ) : (
            <span className="magnetic-mark">✳</span>
          )}
          <span>{done ? "A good start." : String(values.title)}</span>
          <ArrowUpRight size={16} />
        </motion.button>
      </div>
      <span className="magnetic-caption" role="status">
        {done ? "CLICK AGAIN TO RESET" : "POINTER-RESPONSIVE ACTION"}
      </span>
    </div>
  );
}
