import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { buildEnvironment, getScenePreset, SCENE_CATALOG } from "./scene-catalog";

describe("100-scene environment library", () => {
  it("contains 100 uniquely identified scenes across the ten requested categories", () => {
    expect(SCENE_CATALOG).toHaveLength(100);
    expect(new Set(SCENE_CATALOG.map((scene) => scene.id)).size).toBe(100);
    expect(new Set(SCENE_CATALOG.map((scene) => scene.category)).size).toBe(10);
  });

  it("resolves every preset and builds a non-empty Three.js environment", () => {
    for (const preset of SCENE_CATALOG) {
      expect(getScenePreset(preset.id)).toBe(preset);
      const group = buildEnvironment(preset.id);
      expect(group.name).toBe(`environment:${preset.id}`);
      let meshCount = 0;
      group.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          meshCount += 1;
          expect(object.geometry).toBeInstanceOf(THREE.BufferGeometry);
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          expect(materials.length).toBeGreaterThan(0);
          object.geometry.dispose();
          materials.forEach((material) => material.dispose());
        }
      });
      expect(meshCount).toBeGreaterThan(0);
    }
  });

  it("falls back safely when an unknown scene id is requested", () => {
    expect(getScenePreset("missing-scene").id).toBe("scene-1");
    expect(buildEnvironment("missing-scene").name).toBe("environment:scene-1");
  });
});
