export type CameraMode = "perspective" | "orthographic";

export interface SceneSettings {
  cameraMode: CameraMode;
  cameraDepth: number;
  parallaxEnabled: boolean;
}

export const MIN_CAMERA_DEPTH = 5;
export const MAX_CAMERA_DEPTH = 12;
export const DEFAULT_SCENE_SETTINGS: Readonly<SceneSettings> = {
  cameraMode: "perspective",
  cameraDepth: 8,
  parallaxEnabled: true,
};

export function clampCameraDepth(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SCENE_SETTINGS.cameraDepth;
  return Math.min(MAX_CAMERA_DEPTH, Math.max(MIN_CAMERA_DEPTH, value));
}

export function getParallaxOffset(
  pointerX: number,
  pointerY: number,
  layerDepth: number,
  enabled: boolean,
): { x: number; y: number } {
  if (!enabled) return { x: 0, y: 0 };
  const safeX = Number.isFinite(pointerX) ? Math.min(1, Math.max(-1, pointerX)) : 0;
  const safeY = Number.isFinite(pointerY) ? Math.min(1, Math.max(-1, pointerY)) : 0;
  const depth = Number.isFinite(layerDepth) ? Math.max(0, layerDepth) : 0;
  const strength = Math.min(0.16, depth * 0.012);
  const offsetX = safeX * strength;
  const offsetY = -safeY * strength;
  return {
    x: offsetX === 0 ? 0 : offsetX,
    y: offsetY === 0 ? 0 : offsetY,
  };
}
