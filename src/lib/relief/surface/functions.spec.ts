import { chromaFor, hueAngle, resolveContrast, resolveTone, spectrumDelay } from './functions';

describe('plane resolution', () => {
  it('inherits tone and contrast from the parent plane', () => {
    expect(resolveTone(undefined, 'night', false)).toBe('night');
    expect(resolveTone(undefined, undefined, false)).toBe('deep');
    expect(resolveContrast(undefined, 'ambient', false)).toBe('ambient');
  });

  it('turns planes Pale with High ink for more contrast, except Night', () => {
    expect(resolveTone('deep', undefined, true)).toBe('pale');
    expect(resolveTone('night', undefined, true)).toBe('night');
    expect(resolveContrast('ambient', undefined, true)).toBe('high');
  });

  it('maps hue names to angles, graphite to drained violet', () => {
    expect(hueAngle(undefined)).toBeNull();
    expect(hueAngle('teal')).toBe(200);
    expect(hueAngle(12)).toBe(12);
    expect(hueAngle('graphite')).toBe(287);
    expect(chromaFor('graphite')).toBe(0.012);
    expect(chromaFor('teal')).toBeNull();
  });

  it('starts the spectrum walk at the plane hue', () => {
    expect(spectrumDelay(180)).toBe('-60s');
  });
});
