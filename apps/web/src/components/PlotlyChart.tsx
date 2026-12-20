import { useEffect, useRef, useState } from 'react';
import Plotly from 'plotly.js-dist-min';
import type { Config, Data, Layout, PlotMouseEvent } from 'plotly.js-dist-min';
import { readSolutionId } from '../lib/read-solution-id.ts';

interface PlotlyChartProps {
  data: Data[];
  layout: Partial<Layout>;
  config?: Partial<Config>;
  onPointClick?: (solutionId: string) => void;
}

export function PlotlyChart({ data, layout, config, onPointClick }: PlotlyChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const lifecycleRef = useRef(Promise.resolve());
  const [renderFailed, setRenderFailed] = useState(false);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return undefined;
    }

    let cancelled = false;

    const render = async (): Promise<void> => {
      if (cancelled) return;
      setRenderFailed(false);
      try {
        const graph = await Plotly.react(element, data, layout, config);
        if (cancelled) {
          return;
        }

        graph.on('plotly_click', (event: PlotMouseEvent) => {
          const point = event.points[0];
          if (!point || !onPointClick) {
            return;
          }
          const solutionId = readSolutionId(point.customdata);
          if (solutionId) {
            onPointClick(solutionId);
          }
        });
      } catch {
        if (!cancelled) setRenderFailed(true);
      }
    };

    // Plotly mutates the element asynchronously. Serialize rendering and cleanup
    // so an old effect cannot purge the graph owned by a newer effect.
    lifecycleRef.current = lifecycleRef.current.then(render);

    const handleResize = (): void => {
      lifecycleRef.current = lifecycleRef.current
        .then(() => { if (!cancelled) return Plotly.Plots.resize(element); })
        .catch(() => { if (!cancelled) setRenderFailed(true); });
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleResize);
      lifecycleRef.current = lifecycleRef.current
        .then(() => { Plotly.purge(element); })
        .catch(() => undefined);
    };
  }, [config, data, layout, onPointClick]);

  return (
    <>
      {renderFailed ? <p className="error" role="alert">Не удалось построить 3D-график.</p> : null}
      <div ref={containerRef} className="plotly-root" data-testid="results-chart" />
    </>
  );
}
