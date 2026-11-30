export const inputPreviewDuration = 1200;

export const frameDuration = (note: string, last: boolean) =>
  Math.min(5200, Math.max(3000, 2300 + note.length * 27)) + (last ? 1000 : 0);

export const nextFrame = (current: number, length: number) => (current + 1) % length;

export const shouldPlay = (requested: boolean, visible: boolean, pageVisible: boolean) =>
  requested && visible && pageVisible;

export type PlaybackViewport = { visible: boolean; centerReady: boolean };

export const resolvePlaybackViewport = (
  top: number,
  bottom: number,
  viewportTop: number,
  viewportHeight: number,
  centerReady: boolean,
): PlaybackViewport => {
  const height = bottom - top;
  const visibleHeight = Math.max(0, Math.min(bottom, viewportTop + viewportHeight) - Math.max(top, viewportTop));
  const visible = height > 0 && viewportHeight > 0 && visibleHeight >= Math.min(height, viewportHeight) * 0.25;
  const center = (top + bottom) / 2 - viewportTop;
  const centered = center >= viewportHeight * 0.35 && center <= viewportHeight * 0.65;
  return { visible, centerReady: visible && (centerReady || centered) };
};
