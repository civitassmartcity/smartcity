import { Container, Graphics, Text } from "pixi.js";
import { greenSpaces, roadRoutes } from "../../data/city.js";
import { drawLine, drawPolygon } from "./graphics.js";

function quadraticPoint(route, t) {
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
}

function drawTerrain(world) {
  drawPolygon(
    world,
    [
      [2100, 0],
      [4200, 1250],
      [2100, 2500],
      [0, 1250],
    ],
    0x394832,
    0x526447,
    9,
  );
  drawPolygon(
    world,
    [
      [2100, 38],
      [4140, 1250],
      [2100, 2462],
      [60, 1250],
    ],
    0x7f9f4d,
    null,
  );

  const texture = new Graphics();
  for (let row = 0; row < 15; row += 1) {
    for (let column = 0; column < 22; column += 1) {
      const x = 140 + column * 185 + (row % 2) * 35;
      const y = 115 + row * 160;
      texture.circle(x, y, 2).fill({ color: 0x9abb76, alpha: 0.33 });
    }
  }
  world.addChild(texture);

  greenSpaces.forEach(({ x, y, width, depth }, index) => {
    const park = new Container();
    const parkShape = new Graphics()
      .poly([x - width / 2, y, x, y - depth / 2, x + width / 2, y, x, y + depth / 2])
      .fill(index % 3 === 0 ? 0x6b9a50 : 0x5d894a)
      .stroke({ color: 0x9bb768, width: 3 });
    park.addChild(parkShape);
    // Community garden plots inside selected neighborhood parks.
    if (index % 2 === 0) {
      const gardenX = x + width * 0.12;
      const gardenY = y - depth * 0.04;
      const garden = new Graphics()
        .poly([
          gardenX - 22, gardenY,
          gardenX, gardenY - 11,
          gardenX + 22, gardenY,
          gardenX, gardenY + 11,
        ])
        .fill(0x795d3d)
        .stroke({ color: 0xd1c28f, width: 2 });
      for (let row = 0; row < 3; row += 1) {
        garden
          .moveTo(gardenX - 12, gardenY - 5 + row * 4)
          .lineTo(gardenX + 12, gardenY - 5 + row * 4)
          .stroke({ color: row === 1 ? 0x9bc46d : 0x719d58, width: 2 });
      }
      garden
        .moveTo(gardenX - 27, gardenY + 15)
        .lineTo(gardenX + 27, gardenY + 15)
        .stroke({ color: 0xd8c79c, width: 3, cap: "round" });
      park.addChild(garden);
    }
    for (let tree = 0; tree < 4; tree += 1) {
      const treeX = x - width * 0.28 + tree * width * 0.18;
      const treeY = y + depth * 0.12 - tree * depth * 0.08;
      park.addChild(new Graphics().ellipse(treeX, treeY + 8, 12, 5).fill(0x263b2c));
      park.addChild(
        new Graphics().circle(treeX, treeY, 10).fill(tree % 2 ? 0x79ad66 : 0x5c965c),
      );
      park.addChild(new Graphics().circle(treeX - 3, treeY - 4, 5).fill(0x93c574));
    }
    world.addChild(park);
  });

  const river = new Graphics()
    .moveTo(80, 470)
    .bezierCurveTo(800, 300, 1230, 730, 2050, 1040)
    .bezierCurveTo(2850, 1340, 3380, 1560, 4140, 1980)
    .stroke({ color: 0x218276, width: 24, cap: "round" });
  world.addChild(river);
}

function drawRoads(world) {
  const roads = new Container();
  const laneMarks = new Container();
  roadRoutes.forEach((route, index) => {
    const width = route.width;
    const major = width >= 42;
    const outer = new Graphics()
      .moveTo(route.start.x, route.start.y)
      .quadraticCurveTo(route.control.x, route.control.y, route.end.x, route.end.y)
      .stroke({ color: 0x343638, width: width + 9, cap: "round", join: "round" });
    const asphalt = new Graphics()
      .moveTo(route.start.x, route.start.y)
      .quadraticCurveTo(route.control.x, route.control.y, route.end.x, route.end.y)
      .stroke({
        color: major ? 0x686a69 : 0x595b5b,
        width,
        cap: "round",
        join: "round",
      });
    roads.addChild(outer, asphalt);

    for (let dash = 0; dash < 12; dash += 2) {
      const from = quadraticPoint(route, dash / 12 + 0.015);
      const to = quadraticPoint(route, dash / 12 + 0.075);
      drawLine(
        laneMarks,
        [
          [from.x, from.y],
          [to.x, to.y],
        ],
        0xe0ddcf,
        2,
      );
    }

    if (route.flow !== "both") {
      for (const t of [0.32, 0.68]) {
        const position = quadraticPoint(route, t);
        const before = quadraticPoint(route, t - 0.01);
        const after = quadraticPoint(route, t + 0.01);
        let angle = Math.atan2(after.y - before.y, after.x - before.x);
        if (route.flow === "reverse") angle += Math.PI;
        const arrow = new Graphics()
          .poly([-7, -5, 7, 0, -7, 5])
          .fill({ color: 0xf0ead6, alpha: 0.82 });
        arrow.position.set(position.x, position.y);
        arrow.rotation = angle;
        laneMarks.addChild(arrow);
      }
    }
  });
  world.addChild(roads, laneMarks);
}

const districts = [
  ["AGDAL", 2050, 330],
  ["HASSAN", 2650, 700],
  ["HAY RIAD", 3280, 1100],
  ["CENTRE VILLE", 2050, 1160],
  ["YACOUB EL MANSOUR", 1260, 1040],
  ["OCÉAN", 760, 1240],
  ["SOUISSI", 2780, 1730],
  ["SALÉ MÉDINA", 2020, 2090],
  ["TABRIQUET", 1310, 1830],
  ["TAKADDOUM", 3020, 1810],
  ["MABELLA", 940, 1510],
  ["AVIATION", 2690, 1250],
];

function drawDistrictLabels(world) {
  for (const [label, x, y] of districts) {
    const districtText = new Text({
      text: label,
      style: {
        fontFamily: "Arial",
        fontSize: 22,
        fontWeight: "bold",
        fill: 0xa9c1b0,
        letterSpacing: 3,
      },
    });
    districtText.alpha = 0.24;
    districtText.position.set(x, y);
    world.addChild(districtText);
  }
}

export function drawCityGround(world) {
  drawTerrain(world);
  drawRoads(world);
  drawDistrictLabels(world);
}
