// @vitest-environment happy-dom
import { StrictMode, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Data, PlotlyHTMLElement } from 'plotly.js-dist-min';
import { PlotlyChart } from './PlotlyChart.tsx';

const plotly = vi.hoisted(() => ({
  react: vi.fn(),
  purge: vi.fn(),
  Plots: { resize: vi.fn() },
}));

vi.mock('plotly.js-dist-min', () => ({ default: plotly }));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

describe('PlotlyChart lifecycle', () => {
  let container: HTMLDivElement;
  let root: Root;
  let mounted: boolean;
  const data: Data[] = [];
  const layout = {};

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    mounted = true;
    plotly.react.mockImplementation(async (element: PlotlyHTMLElement) => {
      element.on = vi.fn();
      return element;
    });
    plotly.purge.mockImplementation((element: Partial<PlotlyHTMLElement>) => {
      delete element.on;
    });
  });

  afterEach(async () => {
    if (mounted) await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  it('keeps the active graph and click handler after StrictMode replays effects', async () => {
    const onSelect = vi.fn();
    await act(async () => {
      root.render(<StrictMode><PlotlyChart data={data} layout={layout} onPointClick={onSelect} /></StrictMode>);
    });
    const element = container.querySelector('[data-testid="results-chart"]') as PlotlyHTMLElement;
    expect(element.on).toBeTypeOf('function');
    expect(element.on).toHaveBeenCalledTimes(1);
    const [event, registeredHandler] = vi.mocked(element.on).mock.calls[0]!;
    const handler = registeredHandler as (event: { points: { customdata: string }[] }) => void;
    expect(event).toBe('plotly_click');
    handler({ points: [{ customdata: 'solution-1' }] });
    expect(onSelect).toHaveBeenCalledWith('solution-1');
  });

  it('waits for an in-flight render before purging and rendering new data', async () => {
    const pending = deferred<PlotlyHTMLElement>();
    plotly.react.mockReturnValueOnce(pending.promise);
    await act(async () => root.render(<PlotlyChart data={data} layout={layout} />));
    const element = container.querySelector('[data-testid="results-chart"]') as PlotlyHTMLElement;
    await act(async () => root.render(<PlotlyChart data={[]} layout={layout} />));
    expect(plotly.react).toHaveBeenCalledTimes(1);
    expect(plotly.purge).not.toHaveBeenCalled();
    await act(async () => pending.resolve(element));
    expect(plotly.react).toHaveBeenCalledTimes(2);
    expect(plotly.purge).toHaveBeenCalledTimes(1);
    expect(element.on).toHaveBeenCalledTimes(1);
  });

  it('purges only after a pending render settles on unmount', async () => {
    const pending = deferred<PlotlyHTMLElement>();
    plotly.react.mockReturnValueOnce(pending.promise);
    await act(async () => root.render(<PlotlyChart data={data} layout={layout} />));
    const element = container.querySelector('[data-testid="results-chart"]') as PlotlyHTMLElement;
    await act(async () => root.unmount());
    mounted = false;
    expect(plotly.purge).not.toHaveBeenCalled();
    await act(async () => pending.resolve(element));
    expect(plotly.purge).toHaveBeenCalledExactlyOnceWith(element);
  });

  it('reports a render failure and recovers when data changes', async () => {
    plotly.react.mockRejectedValueOnce(new Error('WebGL unavailable'));
    await act(async () => root.render(<PlotlyChart data={data} layout={layout} />));
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('график');
    await act(async () => root.render(<PlotlyChart data={[]} layout={layout} />));
    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(plotly.react).toHaveBeenCalledTimes(2);
  });
});
