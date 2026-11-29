export const DEFAULT_TIMELINE_DURATION = 10;

export interface CharacterPose {
  x: number;
  y: number;
  rotation: number;
}

export function clampTimelineTime(time: number, duration = DEFAULT_TIMELINE_DURATION): number {
  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : DEFAULT_TIMELINE_DURATION;
  if (!Number.isFinite(time)) return 0;
  return Math.min(safeDuration, Math.max(0, time));
}

export function formatTimelineTime(time: number): string {
  const safeTime = clampTimelineTime(time);
  const minutes = Math.floor(safeTime / 60);
  const seconds = safeTime - minutes * 60;
  return `${String(minutes).padStart(2, "0")}:${seconds.toFixed(2).padStart(5, "0")}`;
}

export function getCharacterPose(time: number, duration = DEFAULT_TIMELINE_DURATION): CharacterPose {
  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : DEFAULT_TIMELINE_DURATION;
  const progress = clampTimelineTime(time, safeDuration) / safeDuration;
  return {
    x: -2.2 + progress * 4.4,
    y: Math.sin(progress * Math.PI * 4) * 0.08,
    rotation: Math.sin(progress * Math.PI * 4) * 0.035,
  };
}
