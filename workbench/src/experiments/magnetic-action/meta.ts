import type { Experiment } from "../../lib/types";
import component from "./Demo";
export default {
  id: "magnetic-action",
  title: "Magnetic action",
  category: "Motion",
  date: "2026-11-02",
  description:
    "A button that follows your pointer, with adjustable pull and a press response.",
  hint: "Move around the button, then give it a click.",
  tags: ["button", "cursor", "spring"],
  inspiration: {
    name: "Nexvyn UI · considered micro-interactions",
    url: "https://ui.nexvyn.dev/",
  },
  component,
  controls: [
    { key: "accent", label: "Accent color", type: "color", default: "#ff713e" },
    {
      key: "strength",
      label: "Magnetic pull",
      type: "range",
      default: 18,
      min: 0,
      max: 35,
      unit: "px",
    },
    {
      key: "radius",
      label: "Corner radius",
      type: "range",
      default: 16,
      min: 0,
      max: 40,
      unit: "px",
    },
    {
      key: "title",
      label: "Button label",
      type: "text",
      default: "Run experiment",
    },
  ],
} satisfies Experiment;
