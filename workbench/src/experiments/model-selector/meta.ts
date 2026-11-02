import type { Experiment } from "../../lib/types";
import component from "./Demo";
export default {
  id: "model-selector",
  title: "Model selector",
  category: "Inputs",
  date: "2026-11-02",
  description:
    "A keyboard-friendly selection list with descriptions and a task-routing state.",
  hint: "Choose a model with the mouse or arrow keys.",
  tags: ["selection", "form", "AI"],
  inspiration: {
    name: "Pin UI · Selection List",
    url: "https://www.pinui.xyz/components/selection-list",
  },
  component,
  controls: [
    { key: "accent", label: "Accent color", type: "color", default: "#78c7b0" },
    {
      key: "radius",
      label: "Corner radius",
      type: "range",
      default: 20,
      min: 0,
      max: 32,
      unit: "px",
    },
    {
      key: "details",
      label: "Show descriptions",
      type: "toggle",
      default: true,
    },
    {
      key: "title",
      label: "Card title",
      type: "text",
      default: "Choose a model",
    },
  ],
} satisfies Experiment;
