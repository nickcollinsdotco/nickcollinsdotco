import type { ComponentType } from "react";

export type Values = Record<string, string | number | boolean>;
export type DemoProps = { values: Values; reducedMotion: boolean };
export type Control =
  | {
      key: string;
      label: string;
      type: "range";
      default: number;
      min: number;
      max: number;
      step?: number;
      unit?: string;
    }
  | { key: string; label: string; type: "color" | "text"; default: string }
  | {
      key: string;
      label: string;
      type: "select";
      default: string;
      options: string[];
    }
  | { key: string; label: string; type: "toggle"; default: boolean };
export type Experiment = {
  id: string;
  title: string;
  category: "Cards" | "Inputs" | "Motion" | "Typography";
  description: string;
  hint: string;
  date: string;
  tags: string[];
  inspiration: { name: string; url: string };
  controls: Control[];
  component: ComponentType<DemoProps>;
};
export type Preset = {
  id: string;
  experimentId: string;
  name: string;
  values: Values;
  createdAt: string;
};
export type Idea = {
  id: string;
  title: string;
  brief: string;
  reference: string;
  status: "Idea" | "Exploring" | "Built";
  createdAt: string;
};
export type Notebook = {
  version: 1;
  favorites: string[];
  presets: Preset[];
  ideas: Idea[];
};
