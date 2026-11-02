import type { Experiment } from "../../lib/types";
import component from "./Demo";
export default {
  id: "budget-pulse",
  title: "Budget pulse",
  category: "Cards",
  date: "2026-11-02",
  description:
    "A segmented budget meter with period switching and live spend breakdowns.",
  hint: "Change the period, then adjust the budget.",
  tags: ["data", "dashboard", "meter"],
  inspiration: {
    name: "Yuri Gokoryan · UI card studies",
    url: "https://x.com/yurygok",
  },
  component,
  controls: [
    { key: "accent", label: "Signal color", type: "color", default: "#b6ef68" },
    {
      key: "budget",
      label: "Budget used",
      type: "range",
      default: 64,
      min: 0,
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
      default: "Agent budget",
    },
  ],
} satisfies Experiment;
