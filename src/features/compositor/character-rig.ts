export const CHARACTER_PARTS = [
  { id: "root", label: "Personagem", parent: null },
  { id: "head", label: "Cabeça", parent: "root" },
  { id: "hair", label: "Cabelo", parent: "head" },
  { id: "eye-left", label: "Olho esquerdo", parent: "head" },
  { id: "eye-right", label: "Olho direito", parent: "head" },
  { id: "torso", label: "Tronco", parent: "root" },
  { id: "arm-left", label: "Braço esquerdo", parent: "root" },
  { id: "arm-right", label: "Braço direito", parent: "root" },
  { id: "hand-left", label: "Mão esquerda", parent: "arm-left" },
  { id: "hand-right", label: "Mão direita", parent: "arm-right" },
  { id: "leg-left", label: "Perna esquerda", parent: "root" },
  { id: "leg-right", label: "Perna direita", parent: "root" },
] as const;

export type CharacterPartId = (typeof CHARACTER_PARTS)[number]["id"];

export function getCharacterPartLabel(id: CharacterPartId): string {
  return CHARACTER_PARTS.find((part) => part.id === id)?.label ?? "Parte do personagem";
}
