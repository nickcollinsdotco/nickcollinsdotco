import { useState } from "react";
import { motion } from "motion/react";
import { ArrowUpRight, Layers } from "lucide-react";
import type { DemoProps } from "../../lib/types";
import "./styles.css";
export default function CardStack({ values, reducedMotion }: DemoProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(2);
  const [keyboard, setKeyboard] = useState(false);
  return (
    <div className="stack-demo">
      <div className="stack-cards">
        {["Form &\nfunction.", "Objects\nin motion.", String(values.title)].map(
          (title, i) => (
            <motion.button
              key={i}
              aria-pressed={active === i}
              onClick={(e) => {
                setKeyboard(e.detail === 0);
                setActive(i);
                setOpen(true);
              }}
              animate={{
                rotate: reducedMotion
                  ? 0
                  : open
                    ? (i - 1) * Number(values.spread)
                    : (i - 2) * -5,
                x: open ? (i - 1) * 65 : 0,
                y: open ? (active === i ? -18 : 0) : (2 - i) * -8,
                scale: active === i ? 1 : 0.94,
              }}
              transition={
                reducedMotion || keyboard
                  ? { duration: 0 }
                  : {
                      type: "spring",
                      duration: 0.45,
                      bounce: Number(values.bounce),
                    }
              }
              style={{
                zIndex: active === i ? 5 : i,
                background:
                  i === 2
                    ? String(values.accent)
                    : i === 1
                      ? "#dad3c6"
                      : "#b9b7b0",
              }}
            >
            <span className="stack-card-top">
                FIELD NOTES <ArrowUpRight size={16} />
              </span>
              <span className="stack-art" aria-hidden="true">
                {Array.from({ length: 8 }, (_, n) => (
                  <i key={n} style={{ transform: `rotate(${n * 22.5}deg)` }} />
                ))}
              </span>
              <strong>{title}</strong>
            <span className="stack-card-bottom">
                DESIGN COLLECTION <span>0{i + 1}</span>
              </span>
            </motion.button>
          ),
        )}
      </div>
      <button
        className="stack-trigger"
        aria-expanded={open}
        onClick={(e) => {
          setKeyboard(e.detail === 0);
          setOpen(!open);
        }}
      >
        <Layers size={13} />
        {open ? "Close stack" : "Spread cards"}
      </button>
    </div>
  );
}
