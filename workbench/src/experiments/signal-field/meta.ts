import type { Experiment } from "../../lib/types";
import component from "./Demo";
export default {
  id: "signal-field",
  title: "Signal field",
  category: "Cards",
  date: "2026-11-02",
  description:
    "An interactive activity chart. Hover to inspect a day; click to pin it.",
  hint: "Hover or focus a column. Click to pin a day.",
  tags: ["chart", "activity", "data"],
  inspiration: {
    name: "Yuri Gokoryan · activity cards",
    url: "https://x.com/yurygok",
  },
  component,
  controls: [
    { key: "accent", label: "Signal color", type: "color", default: "#9f8bff" },
    {
      key: "amplitude",
      label: "Signal amplitude",
      type: "range",
      default: 70,
      min: 20,
      max: 100,
      unit: "%",
    },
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
      key: "title",
      label: "Card title",
      type: "text",
      default: "Activity signal",
    },
  ],
} satisfies Experiment;
