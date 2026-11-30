import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { tiltFor, useProximityTilt } from './useProximityTilt';

const r = { left: 0, top: 0, width: 200, height: 100 };

describe('tiltFor', () => {
  it('centre is flat', () => expect(tiltFor(r, 100, 50, 120, 12)).toEqual({ rx: 0, ry: 0 }));
  it('right edge leans right, top edge leans back', () => {
    expect(tiltFor(r, 200, 50, 120, 12).ry).toBeCloseTo((12 * 100) / 220);
    expect(tiltFor(r, 100, 0, 120, 12).rx).toBeCloseTo((12 * 50) / 170);
  });
  it('fades to zero at reach beyond the nearest edge', () => {
    const half = tiltFor(r, 260, 50, 120, 12).ry; // 60px outside
    expect(half).toBeCloseTo(((12 * 160) / 220) * 0.5);
    expect(tiltFor(r, 321, 50, 120, 12)).toEqual({ rx: 0, ry: 0 });
  });
  it('max 0 never leans', () => expect(tiltFor(r, 200, 0, 120, 0)).toEqual({ rx: 0, ry: 0 }));
});

function Probe({ max }: { max: number }) {
  const { ref } = useProximityTilt<HTMLDivElement>(max);
  return <div ref={ref} />;
}

function stubMedia(fine: boolean, reduce: boolean) {
  vi.stubGlobal(
    'matchMedia',
    (q: string) =>
      ({ matches: q === '(pointer: fine)' ? fine : q === '(prefers-reduced-motion: reduce)' ? reduce : false }) as MediaQueryList,
  );
}

const moveListeners = (spy: { mock: { calls: unknown[][] } }) =>
  spy.mock.calls.filter((call) => call[0] === 'pointermove').length;

describe('useProximityTilt', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('adds a pointermove listener on fine pointers', () => {
    stubMedia(true, false);
    const spy = vi.spyOn(window, 'addEventListener');
    render(<Probe max={12} />);
    expect(moveListeners(spy)).toBe(1);
  });

  it('adds no pointermove listener on coarse pointers or reduced motion', () => {
    stubMedia(false, false);
    const spy = vi.spyOn(window, 'addEventListener');
    render(<Probe max={12} />);
    expect(moveListeners(spy)).toBe(0);

    stubMedia(true, true);
    render(<Probe max={12} />);
    expect(moveListeners(spy)).toBe(0);
  });

  it('adds no listener when max is 0', () => {
    stubMedia(true, false);
    const spy = vi.spyOn(window, 'addEventListener');
    render(<Probe max={0} />);
    expect(moveListeners(spy)).toBe(0);
  });
});
