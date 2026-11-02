import { Component, type ReactNode, type CSSProperties } from "react";
import type { Experiment, Values } from "../lib/types";
class DemoBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="demo-error">
        This experiment hit a snag.
        <button onClick={() => this.setState({ failed: false })}>
          Try again
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function Stage({
  experiment,
  values,
  reducedMotion,
  run = 0,
  className = "",
  style,
}: {
  experiment: Experiment;
  values: Values;
  reducedMotion: boolean;
  run?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const Demo = experiment.component;
  return (
    <div
      className={`demo-stage demo-${experiment.id} ${className}`}
      style={style}
      data-reduced={reducedMotion}
    >
      <DemoBoundary key={`${experiment.id}-${run}`}>
        <Demo values={values} reducedMotion={reducedMotion} />
      </DemoBoundary>
    </div>
  );
}
