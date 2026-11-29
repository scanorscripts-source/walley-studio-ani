export const DAY_PERIODS = [
  { id: "morning", label: "Manhã", sky: 0x9bc9e8, fog: 0x9bc9e8, ground: 0x355f52, ambient: 2.1, sun: 2.4, sunColor: 0xffe1b2, sunVisible: true, moonVisible: false },
  { id: "afternoon", label: "Tarde", sky: 0x70a9d2, fog: 0x70a9d2, ground: 0x315747, ambient: 1.8, sun: 2.8, sunColor: 0xffd18a, sunVisible: true, moonVisible: false },
  { id: "sunset", label: "Pôr do sol", sky: 0xb87570, fog: 0xb87570, ground: 0x493d43, ambient: 1.15, sun: 1.7, sunColor: 0xff9b68, sunVisible: true, moonVisible: false },
  { id: "night", label: "Noite", sky: 0x101a35, fog: 0x18223b, ground: 0x172c31, ambient: 0.55, sun: 0.35, sunColor: 0x9ab8ff, sunVisible: false, moonVisible: true },
] as const;

export type DayPeriodId = (typeof DAY_PERIODS)[number]["id"];

export function getDayPeriod(id: DayPeriodId) {
  return DAY_PERIODS.find((period) => period.id === id) ?? DAY_PERIODS[0];
}
