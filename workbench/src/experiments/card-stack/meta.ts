import type { Experiment } from "../../lib/types";
import component from "./Demo";
export default {
  id: "card-stack",
  title: "Tactile stack",
  category: "Motion",
  date: "2026-11-02",
  description:
    "A spring-driven card stack. Adjust the fan, pick a card, and tune the bounce.",
  hint: "Open the stack, then pick a card.",
  tags: ["spring", "layout", "cards"],
  inspiration: {
    name: "React Bits · playful interactions",
    url: "https://reactbits.dev/",
  },
  component,
  controls: [
    { key: "accent", label: "Card color", type: "color", default: "#ffab77" },
    {
      key: "bounce",
      label: "Spring bounce",
      type: "range",
      default: 0.22,
      min: 0,
      max: 0.5,
      step: 0.01,
    },
    {
      key: "spread",
      label: "Fan spread",
      type: "range",
      default: 15,
      min: 0,
      max: 25,
      unit: "°",
    },
    {
      key: "title",
      label: "Front card label",
      type: "text",
      default: "Interface\nfield notes.",
    },
  ],
} satisfies Experiment;
