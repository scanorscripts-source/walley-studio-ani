import { describe, expect, it } from "vitest";
import { CHARACTER_PARTS, getCharacterPartLabel } from "./character-rig";

describe("character rig naming", () => {
  it("provides stable unique IDs for all animation parts", () => {
    const ids = CHARACTER_PARTS.map((part) => part.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("head");
    expect(ids).toContain("arm-left");
    expect(ids).toContain("hand-right");
    expect(ids).toContain("leg-left");
  });

  it("keeps readable Portuguese labels for the rig inspector", () => {
    expect(getCharacterPartLabel("head")).toBe("Cabeça");
    expect(getCharacterPartLabel("arm-right")).toBe("Braço direito");
  });
});
