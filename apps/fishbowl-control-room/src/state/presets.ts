export type SceneIndex = 0 | 1 | 2;

export type PresetApply = {
  scene: SceneIndex;
  population: number;
  clarity: number;
  lightsOn: boolean;
};

export type CatalogItem = {
  id: string;
  kind: "preset" | "note";
  name: string;
  text: string;
  apply?: PresetApply;
};

export const CATALOG: CatalogItem[] = [
  {
    id: "reef-day",
    kind: "preset",
    name: "Reef day watch",
    text: "Bright reef lights, three goldfish, moderately clear water.",
    apply: { scene: 0, population: 3, clarity: 55, lightsOn: true },
  },
  {
    id: "kelp-night",
    kind: "preset",
    name: "Kelp night watch",
    text: "Dim kelp forest, two fish, lights off.",
    apply: { scene: 1, population: 2, clarity: 40, lightsOn: false },
  },
  {
    id: "lagoon-clear",
    kind: "preset",
    name: "Lagoon glass",
    text: "Lagoon scene, four fish, high clarity.",
    apply: { scene: 2, population: 4, clarity: 85, lightsOn: true },
  },
  {
    id: "nursery",
    kind: "preset",
    name: "Nursery bowl",
    text: "One goldfish, reef scene, gentle lighting.",
    apply: { scene: 0, population: 1, clarity: 70, lightsOn: true },
  },
  {
    id: "full-tank",
    kind: "preset",
    name: "Full tank",
    text: "Six fish in the kelp, slightly murky after feeding.",
    apply: { scene: 1, population: 6, clarity: 30, lightsOn: true },
  },
  {
    id: "note-feed",
    kind: "note",
    name: "Feeding note",
    text: "Feed a pinch once a day. Extra flakes cloud the water.",
  },
  {
    id: "note-water",
    kind: "note",
    name: "Water change",
    text: "Change a third of the water each week. Match temperature.",
  },
  {
    id: "note-filter",
    kind: "note",
    name: "Filter check",
    text: "Rinse the sponge in tank water, never tap water.",
  },
  {
    id: "note-algae",
    kind: "note",
    name: "Algae scrape",
    text: "Scrape the viewing glass when clarity drops. Leave the back wall.",
  },
];

export function filterCatalog(query: string, items: CatalogItem[] = CATALOG): CatalogItem[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return items;
  return items.filter((item) => {
    return item.name.toLowerCase().includes(needle) || item.text.toLowerCase().includes(needle);
  });
}
