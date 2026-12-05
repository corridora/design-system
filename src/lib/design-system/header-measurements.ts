import { getContext, setContext } from 'svelte';

const HEADER_MEASUREMENTS = Symbol('header-measurements');

/** Keep each header's measurement separate while headers mount and unmount. */
export function createHeaderMeasurements(onchange: (height: number | undefined) => void) {
  const measurements = new Map<symbol, number | undefined>();
  function publish() {
    let height: number | undefined;
    for (const value of measurements.values()) if (value !== undefined) height = value;
    onchange(height);
  }
  return {
    register() {
      const id = Symbol('header');
      let disposed = false;
      measurements.set(id, undefined);
      return {
        update(height: number | undefined) {
          if (disposed) return;
          measurements.set(id, height !== undefined && Number.isFinite(height) && height > 0 ? height : undefined);
          publish();
        },
        destroy() {
          if (disposed) return;
          disposed = true;
          measurements.delete(id);
          publish();
        },
      };
    },
  };
}

type HeaderMeasurements = ReturnType<typeof createHeaderMeasurements>;
export const provideHeaderMeasurements = (measurements: HeaderMeasurements) => setContext(HEADER_MEASUREMENTS, measurements);
export const useHeaderMeasurements = () => getContext<HeaderMeasurements | undefined>(HEADER_MEASUREMENTS);
