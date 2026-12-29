import {
  Building2,
  BusFront,
  Church,
  Factory,
  Hospital,
  Landmark,
  School,
  ShoppingBag,
  Trees,
  TrainFront,
  Warehouse,
  Waves,
  Zap,
} from "lucide-react";

const districts = [
  "Agdal",
  "Hassan",
  "Hay Riad",
  "Océan",
  "Yacoub El Mansour",
  "Souissi",
  "Aviation",
  "Takaddoum",
  "Mabella",
  "El Menzeh",
  "Salé Médina",
  "Tabriquet",
];

const assets = [
  ["Hôpital universitaire Ibn Sina", "hospital", "purple", Hospital],
  ["Clinique de l'Agdal", "clinic", "purple", Hospital],
  ["Hôpital pédiatrique", "hospital", "purple", Hospital],
  ["Centre de santé Al Amal", "clinic", "purple", Hospital],
  ["Lycée Moulay Youssef", "school", "blue", School],
  ["École primaire Al Fath", "school", "blue", School],
  ["Université Mohammed V", "campus", "blue", Landmark],
  ["Institut des sciences appliquées", "campus", "blue", School],
  ["Gare Rabat-Ville", "station", "blue", TrainFront],
  ["Gare Rabat-Agdal", "station", "blue", TrainFront],
  ["Station tram Bab El Had", "station", "blue", BusFront],
  ["Dépôt de bus municipal", "warehouse", "amber", Warehouse],
  ["Hôtel de ville", "civic", "blue", Landmark],
  ["Préfecture de Rabat", "civic", "blue", Landmark],
  ["Palais de justice", "civic", "purple", Landmark],
  ["Commissariat central", "civic", "purple", Building2],
  ["Caserne de pompiers", "civic", "red", Building2],
  ["Bibliothèque nationale", "cultural", "amber", Building2],
  ["Musée Mohammed VI", "cultural", "amber", Landmark],
  ["Théâtre national", "cultural", "purple", Landmark],
  ["Mosquée Hassan", "dome", "green", Church],
  ["Centre culturel de Salé", "cultural", "amber", Building2],
  ["Marché central", "market", "green", ShoppingBag],
  ["Centre commercial Arribat", "mall", "blue", ShoppingBag],
  ["Halle aux poissons", "market", "blue", Waves],
  ["Hôtel Tour Hassan", "tower", "amber", Building2],
  ["Résidence Les Jardins", "residential", "green", Building2],
  ["Résidence Al Wifaq", "residential", "green", Building2],
  ["Immeuble Hassan II", "tower", "purple", Building2],
  ["Cité universitaire", "residential", "blue", Building2],
  ["Centrale solaire Hay Riad", "industrial", "amber", Zap],
  ["Sous-station électrique Océan", "industrial", "amber", Zap],
  ["Centre de données urbain", "industrial", "blue", Factory],
  ["Usine de traitement des eaux", "industrial", "blue", Factory],
  ["Centre de tri des déchets", "warehouse", "green", Warehouse],
  ["Atelier municipal", "warehouse", "amber", Warehouse],
  ["Serre municipale", "greenhouse", "green", Trees],
  ["Parc urbain Ibn Sina", "park", "green", Trees],
  ["Jardin d'Essais", "park", "green", Trees],
  ["Port fluvial de Salé", "industrial", "blue", Waves],
  ["Centre sportif Al Amal", "sports", "green", Landmark],
  ["Stade municipal", "sports", "green", Landmark],
  ["Piscine olympique", "sports", "blue", Waves],
  ["Bureau de poste Agdal", "civic", "amber", Building2],
  ["Centre administratif Hassan", "civic", "blue", Landmark],
  ["Hôtel des conférences", "hotel", "purple", Building2],
  ["Maison des jeunes Takaddoum", "cultural", "green", Building2],
  ["Centre de congrès", "cultural", "amber", Landmark],
  ["Clinique vétérinaire", "clinic", "green", Hospital],
  ["Centre d'urgence routière", "civic", "red", Building2],
  ["Station de pompage", "industrial", "blue", Factory],
  ["Marché de quartier Mabella", "market", "green", ShoppingBag],
  ["Lycée technique de Salé", "school", "blue", School],
  ["École des métiers du numérique", "campus", "purple", School],
  ["Résidence des Orangers", "residential", "amber", Building2],
  ["Tour d'affaires Marina", "tower", "blue", Building2],
  ["Hôtel des Oudayas", "hotel", "amber", Building2],
  ["Centre de recyclage du verre", "warehouse", "green", Warehouse],
  ["Dépôt logistique régional", "warehouse", "amber", Warehouse],
  ["Centrale de mobilité", "station", "blue", BusFront],
  ["Centre de supervision urbaine", "civic", "purple", Building2],
  ["Laboratoire de qualité de l'air", "industrial", "green", Factory],
  ["Pavillon des expositions", "cultural", "amber", Landmark],
  ["Station de dessalement", "industrial", "blue", Waves],
  ["Centre de secours Salé", "civic", "red", Building2],
];

const styles = [
  "tower",
  "dome",
  "wide",
  "gable",
  "stepped",
  "courtyard",
  "slim",
  "modern",
];
const hues = {
  blue: "#55758c",
  purple: "#706587",
  amber: "#98764f",
  green: "#56765d",
  red: "#925e58",
};
const buildingEmojis = {
  hospital: "🏥",
  clinic: "🩺",
  school: "🏫",
  campus: "🎓",
  station: "🚉",
  warehouse: "🏭",
  civic: "🏛️",
  cultural: "🎭",
  dome: "🕌",
  market: "🛍️",
  mall: "🏬",
  tower: "🏙️",
  residential: "🏘️",
  industrial: "⚡",
  greenhouse: "🌱",
  park: "🌳",
  sports: "🏟️",
  hotel: "🏨",
  house: "🏠",
  villa: "🏡",
  riad: "🏘️",
  shop: "🏪",
  cafe: "☕",
  pharmacy: "💊",
  garage: "🚗",
};
const architectureStyles = {
  hospital: "modern",
  clinic: "modern",
  school: "gable",
  campus: "wide",
  station: "wide",
  warehouse: "wide",
  civic: "stepped",
  dome: "dome",
  market: "wide",
  mall: "wide",
  tower: "tower",
  residential: "modern",
  industrial: "wide",
  greenhouse: "gable",
  park: "courtyard",
  sports: "wide",
  hotel: "tower",
  cultural: "courtyard",
  house: "gable",
  villa: "gable",
  riad: "courtyard",
  shop: "wide",
  cafe: "wide",
  pharmacy: "modern",
  garage: "wide",
};

let layoutSeed = 190427;
function layoutRandom() {
  layoutSeed = (layoutSeed * 16807) % 2147483647;
  return (layoutSeed - 1) / 2147483646;
}

const lots = [];
const parkCells = [
  [3, 8],
  [8, 3],
  [5, 2],
  [2, 5],
  [9, 8],
  [8, 9],
  [1, 2],
  [2, 1],
  [10, 5],
  [5, 10],
  [4, 4],
  [7, 7],
];
const parkCellKeys = new Set(parkCells.map(([column, row]) => `${column}-${row}`));
export const greenSpaces = parkCells.map(([column, row], index) => ({
  x: 2030 + (column - row) * 190,
  // The lattice points are road crossings; green areas belong in the block
  // between crossings, one half block down the isometric grid.
  y: 235 + (column + row) * 110,
  width: 112 + (index % 3) * 12,
  depth: 54 + (index % 3) * 8,
}));

for (let row = 0; row <= 12; row += 1) {
  for (let column = 0; column <= 12; column += 1) {
    if (column + row > 20 || Math.abs(column - row) > 10) continue;
    if (parkCellKeys.has(`${column}-${row}`)) continue;
    const x = 2030 + (column - row) * 190;
    const y = 235 + (column + row) * 110;
    if (Math.abs(x - 2100) / 2100 + Math.abs(y - 1250) / 1250 > 0.95) continue;
    const coreDistance = Math.hypot(column - 6, row - 6);
    const districtDistance = Math.min(
      Math.hypot(column - 2, row - 9),
      Math.hypot(column - 9, row - 2),
      Math.hypot(column - 9, row - 9),
    );
    const densityCenters = [
      [6, 6, 1.35],
      [2, 9, 0.95],
      [9, 2, 0.9],
      [9, 9, 0.85],
    ];
    const clusterScore = Math.max(
      ...densityCenters.map(([centerColumn, centerRow, strength]) => {
        const distance = Math.hypot(column - centerColumn, row - centerRow);
        return strength * Math.exp(-(distance * distance) / 13);
      }),
    );
    const density = 0.35 + clusterScore + layoutRandom() * 0.22;
    lots.push({
      row,
      column,
      x,
      y,
      weight:
        (0.4 +
          Math.max(0, 6.5 - coreDistance) * 1.15 +
          Math.max(0, 2.8 - districtDistance) * 0.9) *
        (0.45 + layoutRandom() * 1.1) *
        (0.4 + density * 1.6),
      density,
      district: districts[(row + Math.floor(column / 2)) % districts.length],
    });
  }
}

function takeWeightedLot(available, architecture) {
  const weighted = available.map((lot) => {
    const eastSide = lot.column > lot.row;
    const typeBoost =
      ["industrial", "warehouse"].includes(architecture) && eastSide
        ? 1.7
        : architecture === "residential"
          ? 0.35 + Math.pow(lot.density, 3) * 7
          : ["hospital", "civic", "cultural", "market"].includes(architecture) &&
              lot.weight > 4
            ? 1.7
            : 1;
    return { lot, value: lot.weight * typeBoost };
  });
  const total = weighted.reduce((sum, item) => sum + item.value, 0);
  let pick = layoutRandom() * total;
  const index = weighted.findIndex((item) => (pick -= item.value) <= 0);
  return available.splice(index < 0 ? available.length - 1 : index, 1)[0];
}

function getBuildingSize(architecture, small = false) {
  if (small)
    return { width: 34 + layoutRandom() * 14, height: 50 + layoutRandom() * 28 };
  if (["tower", "hotel"].includes(architecture)) {
    return { width: 76 + layoutRandom() * 42, height: 255 + layoutRandom() * 170 };
  }
  if (["industrial", "warehouse", "sports", "campus"].includes(architecture)) {
    return { width: 90 + layoutRandom() * 40, height: 78 + layoutRandom() * 70 };
  }
  if (
    ["house", "villa", "riad", "shop", "cafe", "pharmacy", "garage"].includes(
      architecture,
    )
  ) {
    return { width: 44 + layoutRandom() * 30, height: 45 + layoutRandom() * 35 };
  }
  if (architecture === "residential") {
    const highRise = layoutRandom() > 0.18;
    return {
      width: 62 + layoutRandom() * 42,
      height: highRise ? 180 + layoutRandom() * 180 : 82 + layoutRandom() * 55,
    };
  }
  return { width: 82 + layoutRandom() * 50, height: 90 + layoutRandom() * 72 };
}

const availableLots = [...lots];
const occupiedLotKeys = new Set();
export const buildings = assets.map(([name, architecture, hue, icon], index) => {
  const lot = takeWeightedLot(availableLots, architecture);
  occupiedLotKeys.add(`${lot.column}-${lot.row}`);
  const size = getBuildingSize(architecture);
  return {
    x: lot.x + (layoutRandom() - 0.5) * 46,
    y: lot.y + (layoutRandom() - 0.5) * 34,
    ...size,
    hue: ["blue", "purple", "amber", "green", "red"][index % 5],
    color: hues[hue],
    name,
    architecture,
    style: architectureStyles[architecture] ?? styles[index % styles.length],
    icon,
    emoji: buildingEmojis[architecture] ?? "🏢",
    tag: `RBT-${String(index + 1).padStart(3, "0")}`,
    district: lot.district,
    floors: Math.max(2, Math.round(size.height / 24)),
  };
});

const smallBuildingTypes = [
  ["Maison de ville", "house", "amber"],
  ["Villa avec jardin", "villa", "green"],
  ["Riad traditionnel", "riad", "red"],
  ["Commerce de quartier", "shop", "blue"],
  ["Café de quartier", "cafe", "amber"],
  ["Pharmacie de proximité", "pharmacy", "green"],
  ["Garage automobile", "garage", "purple"],
  ["Maison patio", "house", "green"],
  ["Restaurant de quartier", "cafe", "red"],
  ["Librairie independante", "shop", "green"],
  ["Superette", "shop", "amber"],
  ["Banque de proximite", "civic", "blue"],
  ["Atelier de reparation", "garage", "purple"],
  ["Bureau de quartier", "civic", "amber"],
  ["Maison avec patio", "riad", "green"],
  ["Immeuble de logements", "residential", "red"],
  ["Cafe-terrasse", "cafe", "blue"],
  ["Petit commerce", "shop", "purple"],
  ["Bureau de poste", "civic", "red"],
  ["Atelier artisanal", "garage", "amber"],
  ["Boulangerie artisanale", "shop", "amber"],
  ["Petit immeuble résidentiel", "residential", "blue"],
];
const homeCounts = new Map();
const homes = [];
for (let index = 0; index < 150; index += 1) {
  const candidates = lots.filter((lot) => {
    const key = `${lot.column}-${lot.row}`;
    const maxHomes = occupiedLotKeys.has(key)
      ? 0
      : lot.density > 1.25
        ? 9
        : lot.density > 0.82
          ? 6
          : 4;
    return (homeCounts.get(key) ?? 0) < maxHomes;
  });
  const lot = takeWeightedLot(candidates, "residential");
  const key = `${lot.column}-${lot.row}`;
  const slot = homeCounts.get(key) ?? 0;
  homeCounts.set(key, slot + 1);
  const [typeName, architecture, hue] =
    smallBuildingTypes[index % smallBuildingTypes.length];
  const offsets = [
    [-54, -13],
    [0, -13],
    [54, -13],
    [-54, 13],
    [0, 13],
    [54, 13],
    [-54, 0],
    [0, 0],
    [54, 0],
  ];
  const [offsetX, offsetY] = offsets[slot];
  homes.push({
    x: lot.x + offsetX + (layoutRandom() - 0.5) * 20,
    y: lot.y + offsetY + (layoutRandom() - 0.5) * 18,
    ...getBuildingSize(architecture, true),
    hue: ["green", "amber", "blue", "red", "purple"][index % 5],
    name: `${typeName} ${lot.district} ${String(index + 1).padStart(2, "0")}`,
    architecture,
    style: architectureStyles[architecture] ?? "gable",
    icon: Building2,
    emoji: buildingEmojis[architecture] ?? "🏠",
    tag: `HAB-${String(index + 1).padStart(3, "0")}`,
    district: lot.district,
    floors: architecture === "residential" ? 3 + Math.floor(layoutRandom() * 5) : 1,
  });
}

buildings.push(...homes);
buildings.sort((a, b) => a.y - b.y || a.x - b.x);

const sensorTypes = ["traffic", "energy", "waste", "water", "sensor", "alert"];
export const sensors = Array.from({ length: 112 }, (_, index) => {
  const row = index % 14;
  const column = Math.floor(index / 14);
  return {
    x: 170 + column * 550 + (row % 2) * 80,
    y: 180 + row * 155,
    type: sensorTypes[index % sensorTypes.length],
  };
});

export const CITY_WIDTH = 4200;
export const CITY_HEIGHT = 2500;
export const roadRoutes = Array.from({ length: 26 }, (_, index) => {
  const east = index < 13;
  const lane = index % 13;
  // Vary street hierarchy across the map: a few broad avenues, connectors,
  // and narrower local streets, with the pattern repeating irregularly.
  const streetWidths = [50, 34, 29, 42, 27, 36, 31, 46, 28, 38, 30, 33, 26];
  const flow = lane % 4 < 2 ? "both" : lane % 4 === 2 ? "forward" : "reverse";
  const offsets = [0, 4, -3, 5, -4, 2, -5, 1, 4, -2, 3, -1, 0];
  const familyJitter = Math.sin(lane * 2.37 + (east ? 0.8 : 1.9)) * 14;
  const intercept = (east ? -942 : 1412) + lane * 220 + offsets[lane] + familyJitter;
  const start = east
    ? { x: -200, y: intercept - 116 }
    : { x: -200, y: intercept + 116 };
  const end = east
    ? { x: 4400, y: intercept + 2552 }
    : { x: 4400, y: intercept - 2552 };
  // Gentle bends and varying control points make the street network feel
  // grown over time while keeping the blocks clear for buildings.
  const bend = Math.sin(index * 2.17) * 78 + Math.cos(index * 0.73) * 34;
  const control = {
    x: 1550 + ((index * 173) % 1050),
    y: (start.y + end.y) / 2 + bend,
  };
  const d = `M${start.x} ${start.y} Q${control.x} ${control.y} ${end.x} ${end.y}`;
  const reverseD = `M${end.x} ${end.y} Q${control.x} ${control.y} ${start.x} ${start.y}`;
  return {
    id: `street-${index}`,
    d,
    reverseD,
    start,
    end,
    control,
    family: east ? "east" : "west",
    intercept,
    width: streetWidths[(lane + (east ? 0 : 5)) % streetWidths.length],
    flow,
  };
});

const routeSamples = new Map();
function sampleStreet(route, count = 140) {
  if (!routeSamples.has(route.id)) {
    routeSamples.set(
      route.id,
      Array.from({ length: count + 1 }, (_, index) => {
        const t = index / count;
        const inverse = 1 - t;
        return {
          x:
            inverse * inverse * route.start.x +
            2 * inverse * t * route.control.x +
            t * t * route.end.x,
          y:
            inverse * inverse * route.start.y +
            2 * inverse * t * route.control.y +
            t * t * route.end.y,
        };
      }),
    );
  }
  return routeSamples.get(route.id);
}

function findStreetIntersection(first, second) {
  let closest = { distance: Infinity, x: 0, y: 0 };
  for (const a of sampleStreet(first)) {
    for (const b of sampleStreet(second)) {
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (distance < closest.distance) {
        closest = { distance, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      }
    }
  }
  return { x: closest.x, y: closest.y };
}

function nearestStreetPoint(point) {
  let nearest = { distance: Infinity, x: point.x, y: point.y };
  for (const route of roadRoutes) {
    for (const sample of sampleStreet(route)) {
      const distance = Math.hypot(point.x - sample.x, point.y - sample.y);
      if (distance < nearest.distance) nearest = { ...sample, distance };
    }
  }
  return nearest;
}

function clearanceScore(building, x, y) {
  let score = Infinity;
  const roadClearance = building.width * 0.3 + 39;
  for (const route of roadRoutes) {
    for (const point of sampleStreet(route)) {
      score = Math.min(score, Math.hypot(x - point.x, y - point.y) / roadClearance);
    }
  }
  return score;
}

// Nudge every footprint to the safest nearby point so roads and circle aprons
// stay completely clear even where the curving streets bend toward a block.
for (const building of buildings) {
  let best = {
    x: building.x,
    y: building.y,
    score: clearanceScore(building, building.x, building.y),
  };
  if (best.score >= 1) continue;
  for (let radius = 18; radius <= 180; radius += 18) {
    for (let direction = 0; direction < 12; direction += 1) {
      const angle = (direction / 12) * Math.PI * 2;
      const x = building.x + Math.cos(angle) * radius;
      const y = building.y + Math.sin(angle) * radius;
      if (x < 40 || x > 4160 || y < 40 || y > 2460) continue;
      const score = clearanceScore(building, x, y);
      if (score > best.score) best = { x, y, score };
      if (score >= 1.08) break;
    }
    if (best.score >= 1.08) break;
  }
  if (best.score < 1) {
    for (let radius = 210; radius <= 390; radius += 30) {
      for (let direction = 0; direction < 16; direction += 1) {
        const angle = (direction / 16) * Math.PI * 2;
        const x = building.x + Math.cos(angle) * radius;
        const y = building.y + Math.sin(angle) * radius;
        if (x < 40 || x > 4160 || y < 40 || y > 2460) continue;
        const score = clearanceScore(building, x, y);
        if (score > best.score) best = { x, y, score };
        if (score >= 1.08) break;
      }
      if (best.score >= 1.08) break;
    }
  }
  building.x = best.x;
  building.y = best.y;
  if (best.score < 1) {
    const nearestRoad = nearestStreetPoint(building);
    building.width = Math.max(
      30,
      Math.min(building.width, (nearestRoad.distance - 40) / 0.3),
    );
  }
}

// Add compact neighborhood infill around existing residential clusters. Each
// candidate is checked against the street centerlines and nearby footprints,
// so the extra buildings stay inside blocks instead of spilling onto roads.
const infillCandidates = [];
for (const anchor of homes) {
  for (let offsetY = -84; offsetY <= 84; offsetY += 25) {
    for (let offsetX = -108; offsetX <= 108; offsetX += 48) {
      if (offsetX === 0 && offsetY === 0) continue;
      infillCandidates.push({
        x: anchor.x + offsetX + (layoutRandom() - 0.5) * 14,
        y: anchor.y + offsetY + (layoutRandom() - 0.5) * 8,
        district: anchor.district,
        cluster: Math.hypot(offsetX, offsetY),
      });
    }
  }
}
infillCandidates.sort((a, b) => a.cluster - b.cluster || layoutRandom() - 0.5);

const infillBuildings = [];
let towerCount = 0;
let midRiseCount = 0;
for (const candidate of infillCandidates) {
  if (infillBuildings.length === 100) break;
  if (candidate.x < 45 || candidate.x > 4155 || candidate.y < 45 || candidate.y > 2455) continue;
  const slot = infillBuildings.length % 7;
  const buildingClass = slot === 0 && towerCount < 16
    ? "tower"
    : slot > 0 && slot < 4 && midRiseCount < 42
      ? "midrise"
      : "lowrise";
  const typeIndex = (infillBuildings.length * 7 + 3) % smallBuildingTypes.length;
  const [smallTypeName, smallArchitecture, smallHue] = smallBuildingTypes[typeIndex];
  const typeName = buildingClass === "tower"
    ? "Tour résidentielle"
    : buildingClass === "midrise"
      ? "Immeuble résidentiel moyen"
      : smallTypeName;
  const architecture = buildingClass === "tower"
    ? "tower"
    : buildingClass === "midrise"
      ? "residential"
      : smallArchitecture;
  const hue = buildingClass === "tower" ? "blue" : buildingClass === "midrise" ? "amber" : smallHue;
  const size = buildingClass === "lowrise"
    ? getBuildingSize(architecture, true)
    : getBuildingSize(architecture);
  const nearbyRoad = nearestStreetPoint(candidate);
  if (nearbyRoad.distance < size.width * 0.3 + 42) continue;
  const overlapsBuilding = [...buildings, ...infillBuildings].some((building) => {
    const dx = Math.abs(candidate.x - building.x);
    const dy = Math.abs(candidate.y - building.y);
    const horizontalClearance = buildingClass === "lowrise" ? 0.34 : 0.3;
    return dx < (size.width + building.width) * horizontalClearance && dy < 24;
  });
  if (overlapsBuilding) continue;
  infillBuildings.push({
    x: candidate.x,
    y: candidate.y,
    ...size,
    hue: ["green", "amber", "blue", "red", "purple"][infillBuildings.length % 5],
    name: `${typeName} ${candidate.district} ${String(infillBuildings.length + 151).padStart(3, "0")}`,
    architecture,
    style: architectureStyles[architecture] ?? "gable",
    icon: Building2,
    emoji: buildingEmojis[architecture] ?? "🏠",
    tag: `INFILL-${String(infillBuildings.length + 1).padStart(3, "0")}`,
    district: candidate.district,
    floors: buildingClass === "tower"
      ? 12 + Math.floor(layoutRandom() * 8)
      : buildingClass === "midrise"
        ? 6 + Math.floor(layoutRandom() * 5)
        : architecture === "residential"
          ? 3 + Math.floor(layoutRandom() * 5)
          : 1,
  });
  if (buildingClass === "tower") towerCount += 1;
  if (buildingClass === "midrise") midRiseCount += 1;
}
if (infillBuildings.length !== 100) {
  throw new Error(`Expected 100 neighborhood infill buildings, placed ${infillBuildings.length}`);
}
buildings.push(...infillBuildings);
buildings.sort((a, b) => a.y - b.y || a.x - b.x);

// A second residential expansion creates a larger villa belt around the
// existing dense districts, mixed with riads, shops, and a few apartment
// blocks so the new neighborhoods do not read as repeated rows of one model.
const villaCandidates = [];
for (const anchor of [...homes, ...infillBuildings]) {
  for (let offsetY = -100; offsetY <= 100; offsetY += 25) {
    for (let offsetX = -168; offsetX <= 168; offsetX += 42) {
      if (offsetX === 0 && offsetY === 0) continue;
      villaCandidates.push({
        x: anchor.x + offsetX + (layoutRandom() - 0.5) * 12,
        y: anchor.y + offsetY + (layoutRandom() - 0.5) * 7,
        district: anchor.district,
        cluster: Math.hypot(offsetX, offsetY),
      });
    }
  }
}
villaCandidates.sort((a, b) => a.cluster - b.cluster || layoutRandom() - 0.5);

const villaNeighborhood = [];
const neighborhoodTypes = [
  ...Array.from({ length: 80 }, () => ["Villa avec jardin", "villa", "green"]),
  ...Array.from({ length: 30 }, () => ["Villa urbaine", "villa", "amber"]),
  ...Array.from({ length: 24 }, () => ["Riad avec patio", "riad", "red"]),
  ...Array.from({ length: 20 }, () => ["Maison de ville", "house", "amber"]),
  ...Array.from({ length: 18 }, () => ["Commerce de quartier", "shop", "blue"]),
  ...Array.from({ length: 12 }, () => ["Immeuble résidentiel moyen", "residential", "purple"]),
  ...Array.from({ length: 8 }, () => ["Tour résidentielle", "tower", "blue"]),
  ...Array.from({ length: 8 }, () => ["Café de quartier", "cafe", "red"]),
];

for (const candidate of villaCandidates) {
  if (villaNeighborhood.length === 200) break;
  if (candidate.x < 45 || candidate.x > 4155 || candidate.y < 45 || candidate.y > 2455) continue;
  const [typeName, architecture, hue] = neighborhoodTypes[villaNeighborhood.length];
  const size = getBuildingSize(architecture, false);
  if (nearestStreetPoint(candidate).distance < size.width * 0.3 + 45) continue;
  const overlapsBuilding = [...buildings, ...villaNeighborhood].some((building) => {
    const dx = Math.abs(candidate.x - building.x);
    const dy = Math.abs(candidate.y - building.y);
    return dx < (size.width + building.width) * 0.3 && dy < 23;
  });
  if (overlapsBuilding) continue;

  const sizeIndex = villaNeighborhood.length;
  villaNeighborhood.push({
    x: candidate.x,
    y: candidate.y,
    ...size,
    hue: ["green", "amber", "blue", "red", "purple"][sizeIndex % 5],
    color: hues[hue],
    name: `${typeName} ${candidate.district} ${String(sizeIndex + 1).padStart(3, "0")}`,
    architecture,
    style: architectureStyles[architecture] ?? "gable",
    icon: Building2,
    emoji: buildingEmojis[architecture] ?? "🏠",
    tag: `VILLA-${String(sizeIndex + 1).padStart(3, "0")}`,
    district: candidate.district,
    floors: architecture === "tower"
      ? 14 + Math.floor(layoutRandom() * 8)
      : architecture === "residential"
        ? 6 + Math.floor(layoutRandom() * 5)
        : 1 + Math.floor(layoutRandom() * 2),
  });
}
if (villaNeighborhood.length !== 200) {
  throw new Error(`Expected 200 additional neighborhood buildings, placed ${villaNeighborhood.length}`);
}
buildings.push(...villaNeighborhood);
buildings.sort((a, b) => a.y - b.y || a.x - b.x);

const vehicleColors = [
  "#f4bd63",
  "#63bfa8",
  "#77b8ee",
  "#e98e7c",
  "#e7e2d5",
  "#d39af0",
  "#df6c5d",
];
export const vehicles = Array.from({ length: 48 }, (_, index) => {
  const road = roadRoutes[Math.floor(Math.random() * roadRoutes.length)];
  const reverse =
    road.flow === "reverse" || (road.flow === "both" && Math.random() < 0.5);
  return {
    id: `vehicle-${index}`,
    color: vehicleColors[Math.floor(Math.random() * vehicleColors.length)],
    route: `${road.id}${reverse ? "-reverse" : ""}`,
    type:
      index % 13 === 0
        ? "bus"
        : index % 9 === 0
          ? "truck"
          : index % 7 === 0
            ? "taxi"
            : "car",
    delay: `${Math.floor(Math.random() * 40)}s`,
    duration: `${38 + Math.floor(Math.random() * 50)}s`,
  };
});

const possibleSignalJunctions = [];
for (const eastRoad of roadRoutes.slice(0, 13)) {
  for (const westRoad of roadRoutes.slice(13)) {
    const intersection = findStreetIntersection(eastRoad, westRoad);
    possibleSignalJunctions.push({
      ...intersection,
      eastRoadId: eastRoad.id,
      westRoadId: westRoad.id,
    });
  }
}
for (let index = possibleSignalJunctions.length - 1; index > 0; index -= 1) {
  const swapIndex = Math.floor(layoutRandom() * (index + 1));
  [possibleSignalJunctions[index], possibleSignalJunctions[swapIndex]] = [
    possibleSignalJunctions[swapIndex],
    possibleSignalJunctions[index],
  ];
}
const signalizedJunctions = new Set(possibleSignalJunctions.slice(0, 72));
export const roadJunctions = possibleSignalJunctions.map((junction) => ({
  ...junction,
  signalized: signalizedJunctions.has(junction),
  phaseOffset: signalizedJunctions.has(junction) ? layoutRandom() * 18 : 0,
}));
export const trafficLights = roadJunctions.filter((junction) => junction.signalized);

export const wasteBins = Array.from({ length: 42 }, (_, index) => ({
  x: 350 + (index % 7) * 570,
  y: 280 + Math.floor(index / 7) * 340,
  type: ["recyclage", "ordures", "compost"][index % 3],
}));

export const sensorColors = {
  traffic: "#55b9fa",
  energy: "#f8b951",
  alert: "#f07870",
  waste: "#69ccaa",
  water: "#6fcbd5",
  sensor: "#b49afa",
};

export const domainColors = {
  mobilite: "blue",
  energie: "amber",
  securite: "purple",
  environnement: "green",
};
export const domainLabels = {
  mobilite: "MOBILITÉ",
  energie: "ÉNERGIE",
  securite: "SÉCURITÉ",
  environnement: "ENVIRONNEMENT",
};
