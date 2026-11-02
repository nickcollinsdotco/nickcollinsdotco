import { useState, type CSSProperties } from "react";
import { RotateCcw } from "lucide-react";
import type { DemoProps } from "../../lib/types";
import "./styles.css";
export default function TypeReveal({ values, reducedMotion }: DemoProps) {
  const [run, setRun] = useState(0);
  const [keyboard, setKeyboard] = useState(false);
  let index = 0;
  return (
    <div
      className="type-demo"
      data-reduced={reducedMotion || keyboard}
      style={{ "--signal": values.accent } as CSSProperties}
    >
      <div className="type-eyebrow">
        TYPE STUDY / 001 <span>↗</span>
      </div>
      <button
        className="type-words"
        aria-label={`Replay: ${String(values.title)}`}
        onClick={(e) => {
          setKeyboard(e.detail === 0);
          setRun(run + 1);
        }}
      >
        {String(values.title)
          .split("\n")
          .map((line, i) => (
            <span className="type-line" key={`${run}-${i}`}>
              {line.split(" ").map((word, j) => (
                <span
                  key={j}
                  className={`type-word type-${String(values.style).toLowerCase()}`}
                  style={{
                    animationDelay: `${index++ * Number(values.stagger)}ms`,
                  }}
                >
                  {word}{" "}
                </span>
              ))}
            </span>
          ))}
      </button>
      <div className="type-footer">
        <span>STAGGERED WORD REVEAL</span>
        <button
          onClick={(e) => {
            setKeyboard(e.detail === 0);
            setRun(run + 1);
          }}
          aria-label="Replay text animation"
        >
          <RotateCcw size={12} />
        </button>
      </div>
    </div>
  );
}
