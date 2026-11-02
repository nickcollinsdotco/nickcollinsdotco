import type { Experiment } from "../../lib/types";
import component from "./Demo";
export default {
  id: "type-reveal",
  title: "Type in motion",
  category: "Typography",
  date: "2026-11-02",
  description:
    "Word-by-word type reveals with adjustable timing, blur, and rise effects.",
  hint: "Click the type or Replay to watch it enter.",
  tags: ["text", "stagger", "reveal"],
  inspiration: {
    name: "React Bits · text animations",
    url: "https://reactbits.dev/",
  },
  component,
  controls: [
    { key: "accent", label: "Type color", type: "color", default: "#d4fa8c" },
    {
      key: "title",
      label: "Your words",
      type: "text",
      default: "Interfaces\nin motion.",
    },
    {
      key: "stagger",
      label: "Word stagger",
      type: "range",
      default: 70,
      min: 0,
      max: 200,
      step: 10,
      unit: "ms",
    },
    {
      key: "style",
      label: "Reveal style",
      type: "select",
      default: "Rise",
      options: ["Rise", "Blur", "Fade"],
    },
  ],
} satisfies Experiment;
