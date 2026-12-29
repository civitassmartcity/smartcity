import { Graphics } from "pixi.js";

export function colorToNumber(value) {
  return Number.parseInt(value.replace("#", ""), 16);
}

export function drawPolygon(container, points, fill, stroke = 0x91a5ad, width = 2) {
  const shape = new Graphics().poly(points).fill(fill);
  if (stroke !== null) shape.stroke({ color: stroke, width });
  container.addChild(shape);
  return shape;
}

export function drawLine(container, points, color, width = 2) {
  const line = new Graphics().moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) line.lineTo(x, y);
  line.stroke({ color, width, cap: "round", join: "round" });
  container.addChild(line);
  return line;
}
