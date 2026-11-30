import type { CharacterPartId } from "./character-rig";

export interface PartKeyframe {
  time: number;
  rotation: number;
}

export type PartAnimationTracks = Partial<Record<CharacterPartId, PartKeyframe[]>>;

export function setPartKeyframe(
  tracks: PartAnimationTracks,
  partId: CharacterPartId,
  time: number,
  rotation: number,
): PartAnimationTracks {
  if (!Number.isFinite(time) || !Number.isFinite(rotation)) return tracks;
  const safeTime = Math.max(0, time);
  const existing = tracks[partId] ?? [];
  const next = existing.filter((frame) => Math.abs(frame.time - safeTime) > 0.001);
  next.push({ time: safeTime, rotation });
  next.sort((a, b) => a.time - b.time);
  return { ...tracks, [partId]: next };
}

export function removePartKeyframe(
  tracks: PartAnimationTracks,
  partId: CharacterPartId,
  time: number,
): PartAnimationTracks {
  const existing = tracks[partId];
  if (!existing) return tracks;
  const next = existing.filter((frame) => Math.abs(frame.time - time) > 0.001);
  const updated = { ...tracks };
  if (next.length) updated[partId] = next;
  else delete updated[partId];
  return updated;
}

export function getPartRotation(
  tracks: PartAnimationTracks,
  partId: CharacterPartId,
  time: number,
): number {
  const frames = tracks[partId];
  if (!frames?.length) return 0;
  if (time <= frames[0].time) return frames[0].rotation;
  const last = frames[frames.length - 1];
  if (time >= last.time) return last.rotation;
  const rightIndex = frames.findIndex((frame) => frame.time >= time);
  const left = frames[rightIndex - 1];
  const right = frames[rightIndex];
  const span = right.time - left.time;
  if (span <= 0) return right.rotation;
  const progress = (time - left.time) / span;
  return left.rotation + (right.rotation - left.rotation) * progress;
}

export function countPartKeyframes(tracks: PartAnimationTracks): number {
  return Object.values(tracks).reduce((total, frames) => total + (frames?.length ?? 0), 0);
}
