/* Metropolitan Museum Open Access paintings behind each project's
   screenshot, all in the public domain. scripts/paint-plates.mjs redraws
   each one as SVG brush strokes from the source in assets/paintings/, so
   the site ships about 16 kB of code per painting instead of the image.
   The Oxbow title drops its parenthetical lead so the credit stays
   readable; the object number links back to the record. */

export type Painting = {
  projectId: string;
  src: string;
  title: string;
  artist: string;
  year: string;
  metObjectId: number;
  position?: string;
};

const paintings: Painting[] = [
  {
    projectId: "winkfold",
    src: "/images/paintings/winkfold.svg",
    title: "Wheat Field with Cypresses",
    artist: "Vincent van Gogh",
    year: "1889",
    metObjectId: 436535,
  },
  {
    projectId: "trazo",
    src: "/images/paintings/trazo.svg",
    title: "The Great Wave",
    artist: "Katsushika Hokusai",
    year: "about 1830 to 1832",
    metObjectId: 45434,
  },
  {
    projectId: "talvess",
    src: "/images/paintings/talvess.svg",
    title: "Approaching Thunder Storm",
    artist: "Martin Johnson Heade",
    year: "1859",
    metObjectId: 11050,
  },
  {
    projectId: "rixel",
    src: "/images/paintings/rixel.svg",
    title: "The Rocky Mountains, Lander's Peak",
    artist: "Albert Bierstadt",
    year: "1863",
    metObjectId: 10154,
  },
  {
    projectId: "aura",
    src: "/images/paintings/aura.svg",
    title: "Heart of the Andes",
    artist: "Frederic Edwin Church",
    year: "1859",
    metObjectId: 10481,
  },
  {
    projectId: "gridly",
    src: "/images/paintings/gridly.svg",
    title: "The Oxbow",
    artist: "Thomas Cole",
    year: "1836",
    metObjectId: 10497,
  },
  {
    projectId: "zeno",
    src: "/images/paintings/zeno.svg",
    title: "Cypresses",
    artist: "Vincent van Gogh",
    year: "1889",
    metObjectId: 437980,
  },
  {
    projectId: "root",
    src: "/images/paintings/root.svg",
    title: "Still Life with Apples and a Pot of Primroses",
    artist: "Paul Cézanne",
    year: "about 1890",
    metObjectId: 435882,
  },
];

export function getPainting(projectId: string): Painting | null {
  return paintings.find((painting) => painting.projectId === projectId) ?? null;
}
