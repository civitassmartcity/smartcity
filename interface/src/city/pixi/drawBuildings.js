import { Container, Graphics, Text } from "pixi.js";
import { colorToNumber } from "./graphics.js";

const palettes = {
  hospital: [
    [0xe8e4d9, 0xf5f3e9, 0x739aa5],
    [0xd9dfd6, 0xf0eee5, 0x7ca7ae],
  ],
  clinic: [
    [0xe4ddca, 0xf2eee0, 0x8cb9ae],
    [0xe5d8c8, 0xf5eee5, 0x8bb8c0],
  ],
  school: [
    [0xa95743, 0xc97555, 0x625b51],
    [0xd4bd91, 0xe5d4ae, 0x6c7773],
  ],
  campus: [
    [0xd9d8ce, 0xf0eee5, 0x8aa8a9],
    [0xc9d3d3, 0xe9eeee, 0x6f9eae],
  ],
  station: [
    [0x858d89, 0xb9b8ad, 0x626b70],
    [0xaaa99d, 0xd6d3c7, 0x6b858c],
  ],
  warehouse: [
    [0x8b8877, 0xb8ad91, 0x68685f],
    [0x96998c, 0xc9c4b0, 0x727970],
  ],
  civic: [
    [0xb9a989, 0xddd0b4, 0x87785f],
    [0xc2b9a5, 0xe2ddcf, 0x777c7b],
  ],
  cultural: [
    [0xc3aa82, 0xe0cfaa, 0x777468],
    [0xb6a385, 0xd8c7a4, 0x65696a],
  ],
  dome: [
    [0xd5c9ad, 0xe9e0c8, 0x75866b],
    [0xc8bea7, 0xe4dcc6, 0x6c806c],
  ],
  market: [
    [0xc5ad80, 0xdfca9d, 0x71836f],
    [0xb8aa91, 0xd8cfba, 0x667d74],
  ],
  mall: [
    [0xb7c4c3, 0xe1e8e5, 0x56808c],
    [0xc1c8c2, 0xe9e8de, 0x6c8f92],
  ],
  tower: [
    [0x73838c, 0x9cabb0, 0x50616b],
    [0x858c8e, 0xb3b7b3, 0x56656a],
  ],
  residential: [
    [0xc9b99c, 0xe0d3b8, 0x957b5e],
    [0xb7c0ad, 0xd4d4bd, 0x88765f],
    [0xd0bcae, 0xe5d6c7, 0x866b5f],
  ],
  industrial: [
    [0x858b84, 0xb2b7aa, 0x68756e],
    [0x9c9586, 0xc3b69d, 0x6b716c],
  ],
  greenhouse: [
    [0x859b79, 0xb6c99e, 0x648b76],
    [0x91a583, 0xc4d0ad, 0x6e9b88],
  ],
  sports: [[0x9f9b8b, 0xc8c4b2, 0x687971]],
  hotel: [
    [0xc2b8a5, 0xe1d9ca, 0x647983],
    [0xb9c1bd, 0xe2e6de, 0x71848b],
  ],
  house: [
    [0xe0d3bd, 0xf0e7d5, 0xa25d48],
    [0xd3c5aa, 0xe7ddc7, 0x697d73],
    [0xd7c2ab, 0xe8d5bd, 0x8b634f],
  ],
  villa: [
    [0xd8cdb9, 0xeee5d4, 0x9e7857],
    [0xe0d5bc, 0xf0e8d5, 0x8c7c5e],
  ],
  riad: [
    [0xc5a98b, 0xe0c7a5, 0x955444],
    [0xb8997b, 0xd9bea0, 0x7c5045],
  ],
  shop: [
    [0xd9c7a7, 0xe9dcc1, 0x8d6650],
    [0xb5c0b2, 0xd4d7c8, 0x668477],
  ],
  cafe: [
    [0xc7ae8e, 0xe2cbaa, 0x735848],
    [0xc7b9a2, 0xe1d6c2, 0x8b6550],
  ],
  pharmacy: [[0xd9dfd2, 0xf0eee3, 0x679682]],
  garage: [[0xaaa99b, 0xd3cdb9, 0x6b7474]],
  default: [[0xb9b4a7, 0xd8d1c2, 0x77766c]],
};

function getPalette(building) {
  const options = palettes[building.architecture] ?? palettes.default;
  const variant = Number(building.tag.match(/\d+/)?.[0] ?? 0);
  return options[variant % options.length];
}

function getActorRole(building) {
  const name = building.name.toLocaleLowerCase();
  if (name.includes("ville"))
    return {
      code: "M",
      label: "Municipalité",
      color: 0xf0bd57,
      icon: "🏛️",
    };
  if (name.includes("prÃ©fecture") || name.includes("prefecture"))
    return { code: "A", label: "Administration", color: 0x8bbde0 };
  if (
    ["hospital", "clinic"].includes(building.architecture) ||
    name.includes("pompiers") ||
    name.includes("commissariat") ||
    name.includes("urgence")
  )
    return { code: "U", label: "Urgences", color: 0xe57870 };
  if (building.architecture === "station")
    return { code: "T", label: "Transport", color: 0x72c6e8 };
  if (["industrial", "warehouse"].includes(building.architecture))
    return { code: "R", label: "Réseaux urbains", color: 0x75ce9e };
  return null;
}

function addWindows(container, building) {
  const { width, height } = building;
  const rows = Math.max(
    1,
    Math.min(building.floors ?? 4, Math.floor((height - 30) / 25)),
  );
  const windows = new Graphics();
  for (let row = 0; row < rows; row += 1) {
    const usableHeight = Math.max(16, height - 64);
    const y = -height + 40 + row * (usableHeight / Math.max(rows - 1, 1));
    const columns = width < 58 ? 2 : 3;
    for (let column = 0; column < columns; column += 1) {
      const windowWidth = width < 58 ? 7 : 9;
      const spacing = (width - 24) / columns;
      const x = -width / 2 + 12 + column * spacing;
      windows
        .roundRect(x, y, windowWidth, 11, 2)
        .fill(row % 3 === 0 ? 0xf2cb82 : 0xc9e4e4);
    }
  }
  container.addChild(windows);
}

function addArchitectureDetails(container, building) {
  const { architecture, width, height } = building;
  const top = -height;
  const detail = new Graphics();

  if (["hospital", "clinic"].includes(architecture)) {
    const signY = -height * 0.58;
    detail.roundRect(-13, signY - 14, 26, 26, 3).fill(0xf5eee3);
    detail.rect(-3, signY - 9, 6, 18).fill(0xd94c52);
    detail.rect(-9, signY - 3, 18, 6).fill(0xd94c52);
  } else if (["house", "villa", "riad"].includes(architecture)) {
    detail
      .poly([-width * 0.58, top + 26, 0, top - 10, width * 0.58, top + 26, 0, top + 52])
      .fill(architecture === "riad" ? 0xa76452 : 0xa47758)
      .stroke({ color: 0xe3c7a7, width: 2 });
    detail.roundRect(-7, -height * 0.38, 14, height * 0.35, 4).fill(0x513e35);
    if (architecture === "villa")
      detail.rect(width * 0.25, top + 8, 10, 23).fill(0x9f8063);
  } else if (["shop", "cafe", "pharmacy", "garage"].includes(architecture)) {
    const canopy =
      architecture === "pharmacy"
        ? 0x54a985
        : architecture === "cafe"
          ? 0xc47a50
          : 0xd4ad60;
    detail.rect(-width * 0.4, -height * 0.53, width * 0.8, 12).fill(canopy);
    detail
      .rect(-width * 0.27, -height * 0.45, width * 0.54, height * 0.3)
      .fill(0x8cc9cf)
      .stroke({ color: 0xe7dbc3, width: 2 });
  } else if (architecture === "school" || architecture === "campus") {
    detail
      .moveTo(width * 0.28, top + 10)
      .lineTo(width * 0.28, top - 43)
      .stroke({ color: 0xd8d9c9, width: 3 });
    detail
      .poly([width * 0.28, top - 42, width * 0.55, top - 31, width * 0.28, top - 21])
      .fill(0xe47867);
    detail.rect(-8, -25, 16, 20).fill(0xedc273);
  } else if (architecture === "dome") {
    detail
      .ellipse(0, top + 12, width * 0.31, 22)
      .fill(0x82a786)
      .stroke({ color: 0xc5d7bd, width: 3 });
    detail
      .moveTo(0, top - 10)
      .lineTo(0, top - 39)
      .stroke({ color: 0xf1cf7c, width: 4 });
  } else if (architecture === "station") {
    detail
      .poly([
        -width * 0.56,
        top + 36,
        width * 0.56,
        top + 36,
        width * 0.48,
        top + 50,
        -width * 0.48,
        top + 50,
      ])
      .fill(0xd6d0bd)
      .stroke({ color: 0x5e6e77, width: 2 });
    detail
      .moveTo(-width * 0.4, -8)
      .lineTo(width * 0.4, -8)
      .stroke({ color: 0xdbe2e2, width: 3 });
    detail
      .moveTo(-width * 0.4, -2)
      .lineTo(width * 0.4, -2)
      .stroke({ color: 0xdbe2e2, width: 3 });
  } else if (["industrial", "warehouse"].includes(architecture)) {
    detail
      .rect(width * 0.18, top - 30, 12, 42)
      .fill(0x80675b)
      .stroke({ color: 0xc5b29a, width: 2 });
    detail
      .rect(width * 0.34, top - 20, 10, 32)
      .fill(0x80675b)
      .stroke({ color: 0xc5b29a, width: 2 });
    detail
      .rect(-width * 0.34, -height * 0.48, width * 0.29, height * 0.4)
      .fill(0x2b3d43)
      .stroke({ color: 0xc2bda9, width: 2 });
  } else if (["tower", "hotel"].includes(architecture)) {
    detail
      .rect(-width * 0.2, top - 22, width * 0.4, 32)
      .fill(0x526878)
      .stroke({ color: 0xc7d8da, width: 2 });
    detail
      .moveTo(0, top - 22)
      .lineTo(0, top - 50)
      .stroke({ color: 0xc7d8da, width: 3 });
    detail.circle(0, top - 53, 4).fill(0xf5bd64);
  } else if (architecture === "sports") {
    detail
      .ellipse(0, top + 23, width * 0.43, 22)
      .fill(0x42765c)
      .stroke({ color: 0xe7e3ca, width: 3 });
    detail.ellipse(0, top + 23, width * 0.24, 11).stroke({ color: 0xe7e3ca, width: 2 });
  } else if (architecture === "residential") {
    for (const row of [0.35, 0.62, 0.88]) {
      detail
        .moveTo(-width * 0.4, top + height * row)
        .lineTo(-width * 0.08, top + height * row)
        .stroke({ color: 0xe6d6bb, width: 3 });
      detail
        .moveTo(width * 0.08, top + height * row)
        .lineTo(width * 0.4, top + height * row)
        .stroke({ color: 0xe6d6bb, width: 3 });
    }
  } else if (architecture === "civic") {
    for (const offset of [-0.3, -0.1, 0.1, 0.3]) {
      detail
        .moveTo(width * offset, -height * 0.55)
        .lineTo(width * offset, -height * 0.1)
        .stroke({ color: 0xe0d7c2, width: 4 });
    }
  }
  container.addChild(detail);
}

export function drawBuildings(world, buildings) {
  const buildingObjects = new Map();
  const sortedBuildings = [...buildings].sort((a, b) => a.y - b.y || a.x - b.x);

  for (const building of sortedBuildings) {
    const [front, roof, side] = getPalette(building);
    const actorRole = getActorRole(building);
    const { x, y, width, height } = building;
    const container = new Container();
    container.position.set(x, y);
    container.zIndex = y;

    const shadow = new Graphics()
      .ellipse(0, 4, width * 0.65, 11)
      .fill({ color: 0x080e12, alpha: 0.3 });
    container.addChild(shadow);
    if (actorRole) {
      container.addChild(
        new Graphics()
          .ellipse(0, 5, width * 0.76, 15)
          .stroke({ color: actorRole.color, alpha: 0.9, width: 3 })
          .ellipse(0, 5, width * 0.88, 19)
          .stroke({ color: actorRole.color, alpha: 0.25, width: 5 }),
      );
    }
    const leftFace = new Graphics()
      .poly([-width / 2, -height + 26, 0, -height + 52, 0, 0, -width / 2, -26])
      .fill(front)
      .stroke({ color: 0x9eb3bd, alpha: 0.3, width: 1 });
    const rightFace = new Graphics()
      .poly([0, -height + 52, width / 2, -height + 26, width / 2, -26, 0, 0])
      .fill(side);
    const pitchedRoof = ["house", "villa", "riad", "school"].includes(
      building.architecture,
    );
    const roofShape = new Graphics()
      .poly(
        pitchedRoof
          ? [
              -width / 2,
              -height + 26,
              0,
              -height - 22,
              width / 2,
              -height + 26,
              0,
              -height + 52,
            ]
          : [
              -width / 2,
              -height + 26,
              0,
              -height,
              width / 2,
              -height + 26,
              0,
              -height + 52,
            ],
      )
      .fill(roof)
      .stroke({ color: 0xd0dce0, alpha: 0.35, width: 1 });
    container.addChild(leftFace, rightFace, roofShape);

    addWindows(container, building);
    addArchitectureDetails(container, building);

    if (actorRole) {
      const roofBadge = new Container();
      roofBadge.position.set(0, -height + 25);
      const badgeBackground = new Graphics()
        .circle(0, 0, 10)
        .fill({ color: 0x26343a, alpha: 0.96 })
        .stroke({ color: actorRole.color, width: 3 });
      const badgeText = new Text({
        text: actorRole.code,
        style: {
          fontFamily: "Arial",
          fontSize: 11,
          fontWeight: "bold",
          fill: 0xffffff,
        },
      });
      badgeText.anchor.set(0.5);
      roofBadge.addChild(badgeBackground, badgeText);
      container.addChild(roofBadge);

      if (actorRole.icon) {
        const signPost = new Graphics()
          .roundRect(-2, -height - 18, 4, 19, 2)
          .fill(0x45565a);
        const landmarkIcon = new Text({
          text: actorRole.icon,
          style: {
            fontFamily: "Segoe UI Emoji, Apple Color Emoji, sans-serif",
            fontSize: 38,
          },
        });
        landmarkIcon.anchor.set(0.5, 1);
        landmarkIcon.position.set(0, -height - 17);
        container.addChild(signPost, landmarkIcon);
      }
    }

    const label = new Text({
      text: actorRole ? `${actorRole.label} · ${building.name}` : building.name,
      style: {
        fontFamily: "Arial",
        fontSize: 14,
        fill: 0xe0e8e4,
        stroke: { color: 0x18201f, width: 4 },
      },
    });
    label.anchor.set(0.5, 0);
    label.position.set(0, 14);
    label.visible = false;
    container.addChild(label);

    const selectedOutline = new Graphics()
      .poly([-width / 2 - 8, -20, 0, -height - 30, width / 2 + 8, -20, 0, 12])
      .stroke({ color: 0x8ad9bf, width: 4 });
    selectedOutline.visible = false;
    container.addChild(selectedOutline);
    world.addChild(container);
    buildingObjects.set(building.tag, {
      building,
      container,
      label,
      selectedOutline,
      actorRole,
    });
  }

  return buildingObjects;
}

export function updateBuildingSelection(buildingObjects, selectedTag, hoveredTag = "") {
  for (const [tag, object] of buildingObjects) {
    const selected = tag === selectedTag;
    object.selectedOutline.visible = selected;
    object.label.visible = selected || tag === hoveredTag;
  }
}

export function hitTestBuilding(buildingObjects, x, y) {
  const objects = [...buildingObjects.values()].reverse();
  return (
    objects.find(
      ({ building }) =>
        x >= building.x - building.width / 2 - 12 &&
        x <= building.x + building.width / 2 + 12 &&
        y >= building.y - building.height - 42 &&
        y <= building.y + 24,
    )?.building ?? null
  );
}
