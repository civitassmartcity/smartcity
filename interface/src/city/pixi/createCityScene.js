import { Application, Container, Graphics } from "pixi.js";
import {
  CITY_HEIGHT,
  CITY_WIDTH,
  buildings,
  roadRoutes,
  roadJunctions,
  sensorColors,
  sensors,
  trafficLights,
  vehicles,
  wasteBins,
} from "../../data/city.js";
import {
  drawBuildings,
  hitTestBuilding,
  updateBuildingSelection,
} from "./drawBuildings.js";
import { drawCityGround } from "./drawGround.js";
import { colorToNumber } from "./graphics.js";

const MIN_ZOOM = 0.18;
const MAX_ZOOM = 4.5;

function isOccludedByBuilding(x, y, assetBuildings, margin = 18) {
  return assetBuildings.some((building) => {
    const withinFootprint =
      x >= building.x - building.width / 2 - margin &&
      x <= building.x + building.width / 2 + margin &&
      y >= building.y - 40 &&
      y <= building.y + 24;
    const withinFacade =
      x >= building.x - building.width / 2 - margin &&
      x <= building.x + building.width / 2 + margin &&
      y < building.y - 40 &&
      y >= building.y - building.height - 48;
    return withinFootprint || withinFacade;
  });
}

function drawSensorPins(layer, assetBuildings) {
  const graphics = new Graphics();
  sensors.forEach((sensor, index) => {
    const isDemoTrafficSensor = index === 0;
    const isDemoEnergySensor = index === 1;
    const x = isDemoTrafficSensor ? 720 : isDemoEnergySensor ? 835 : sensor.x;
    const y = isDemoTrafficSensor ? 920 : isDemoEnergySensor ? 945 : sensor.y;
    if (!isDemoTrafficSensor && !isDemoEnergySensor && isOccludedByBuilding(x, y, assetBuildings, 10)) return;
    const color = colorToNumber(sensorColors[sensor.type]);
    graphics
      .moveTo(x, y + 7)
      .lineTo(x, y + (isDemoTrafficSensor || isDemoEnergySensor ? 24 : 18))
      .stroke({ color, width: isDemoTrafficSensor || isDemoEnergySensor ? 3 : 2 });
    graphics
      .circle(x, y + 5, isDemoTrafficSensor || isDemoEnergySensor ? 11 : 6)
      .fill(color)
      .stroke({ color: 0xe5f1f2, width: isDemoTrafficSensor || isDemoEnergySensor ? 2.5 : 1.5 });
    graphics.circle(x, y + 5, isDemoTrafficSensor || isDemoEnergySensor ? 4 : 2).fill(0x192329);
    if (isDemoTrafficSensor || isDemoEnergySensor || index % 3 === 0)
      graphics
        .circle(x, y + 5, isDemoTrafficSensor || isDemoEnergySensor ? 19 : 10)
        .stroke({ color, alpha: isDemoTrafficSensor || isDemoEnergySensor ? 0.7 : 0.3, width: 2 });
  });
  layer.addChild(graphics);
}

function hitTestDemoTrafficSensor(x, y) {
  if (Math.hypot(x - 720, y - 925) <= 46) return { id: "MOB-008", type: "traffic" };
  if (Math.hypot(x - 835, y - 950) <= 46) return { id: "ENE-004", type: "energy" };
  return null;
}

function drawStreetFurniture(layer, assetBuildings) {
  const bins = new Graphics();
  wasteBins.forEach((bin) => {
    if (isOccludedByBuilding(bin.x + 12, bin.y + 16, assetBuildings, 8)) return;
    const color =
      bin.type === "recyclage"
        ? 0x318f76
        : bin.type === "compost"
          ? 0x977244
          : 0x66747b;
    bins
      .poly([
        bin.x,
        bin.y,
        bin.x + 24,
        bin.y,
        bin.x + 22,
        bin.y + 32,
        bin.x + 2,
        bin.y + 32,
      ])
      .fill(color)
      .stroke({ color: 0xc3d2cd, width: 2 });
    bins.rect(bin.x - 3, bin.y, 30, 5).fill(0xd6e0d9);
  });
  layer.addChild(bins);
}

function signalPhase(light, seconds) {
  const phase = (seconds + light.phaseOffset) % 18;
  if (phase < 7) return "east";
  if (phase < 9) return "east-yellow";
  if (phase < 16) return "west";
  return "west-yellow";
}

function signalColorForRoute(light, routeId, seconds) {
  const phase = signalPhase(light, seconds);
  const eastApproach = routeId === light.eastRoadId;
  const green = eastApproach ? phase === "east" : phase === "west";
  const yellow = eastApproach ? phase === "east-yellow" : phase === "west-yellow";
  return green ? "green" : yellow ? "yellow" : "red";
}

function isGreenForRoute(light, routeId, seconds) {
  return signalColorForRoute(light, routeId, seconds) === "green";
}

function drawTrafficSignals(layer, assetBuildings) {
  const signals = trafficLights
    .filter(
      (light) => !isOccludedByBuilding(light.x + 24, light.y + 3, assetBuildings, 34),
    )
    .map((light) => {
      const signal = new Container();
      const makeHead = (offset) => {
        const pole = new Graphics()
          .moveTo(offset + 9, 38)
          .lineTo(offset + 9, 24)
          .stroke({ color: 0x29383b, width: 4 });
        const housing = new Graphics()
          .roundRect(offset, -15, 18, 40, 5)
          .fill(0x182226)
          .stroke({ color: 0x899b98, width: 2 });
        const lamps = [new Graphics(), new Graphics(), new Graphics()];
        lamps.forEach((lamp) => lamp.position.set(offset + 9, 0));
        signal.addChild(pole, housing, ...lamps);
        return lamps;
      };
      const eastLamps = makeHead(-22);
      const westLamps = makeHead(5);
      signal.position.set(light.x, light.y);
      layer.addChild(signal);
      return { light, eastLamps, westLamps, current: "" };
    });

  function update(seconds) {
    for (const signal of signals) {
      const state = signalPhase(signal.light, seconds);
      if (signal.current === state) continue;
      signal.current = state;
      const paintHead = (lamps, routeId) => {
        const color = signalColorForRoute(signal.light, routeId, seconds);
        const colors = [
          color === "red" ? 0xeb5c55 : 0x563f3d,
          color === "yellow" ? 0xf0bf52 : 0x625638,
          color === "green" ? 0x55c98b : 0x365844,
        ];
        lamps.forEach((lamp, index) => {
          lamp
            .clear()
            .circle(0, -6 + index * 12, 3.4)
            .fill(colors[index]);
        });
      };
      paintHead(signal.eastLamps, signal.light.eastRoadId);
      paintHead(signal.westLamps, signal.light.westRoadId);
    }
  }

  update(0);
  return { update };
}

function makeRouteSamples(route, reverse, laneOffset = 0) {
  const points = [];
  const samples = 180;
  for (let i = 0; i <= samples; i += 1) {
    const t = reverse ? 1 - i / samples : i / samples;
    const inverse = 1 - t;
    points.push({
      x:
        inverse * inverse * route.start.x +
        2 * inverse * t * route.control.x +
        t * t * route.end.x,
      y:
        inverse * inverse * route.start.y +
        2 * inverse * t * route.control.y +
        t * t * route.end.y,
    });
  }
  if (laneOffset !== 0) {
    points.forEach((point, index) => {
      const before = points[Math.max(0, index - 1)];
      const after = points[Math.min(points.length - 1, index + 1)];
      const dx = after.x - before.x;
      const dy = after.y - before.y;
      const length = Math.hypot(dx, dy) || 1;
      point.x += (-dy / length) * laneOffset;
      point.y += (dx / length) * laneOffset;
    });
  }
  let distance = 0;
  points.forEach((point, index) => {
    if (index > 0) {
      const previous = points[index - 1];
      distance += Math.hypot(point.x - previous.x, point.y - previous.y);
    }
    point.distance = distance;
  });
  return { id: route.id, points, length: distance, isReverse: reverse };
}

function getTrafficStops(route, routeId) {
  const junctionStops = roadJunctions
    .filter((light) => light.eastRoadId === routeId || light.westRoadId === routeId)
    .map((light) => {
      let closest = { distance: Infinity, pathDistance: 0 };
      for (const point of route.points) {
        const distance = Math.hypot(point.x - light.x, point.y - light.y);
        if (distance < closest.distance) {
          closest = { distance, pathDistance: point.distance };
        }
      }
      if (closest.distance > 46) return null;
      return {
        light,
        roadId: routeId,
        distance: Math.max(0, closest.pathDistance - 48),
      };
    })
    .filter(Boolean);
  return junctionStops;
}

function currentRoadId(vehicle) {
  return vehicle.routeId;
}

function canProceed(stop, vehicle, seconds, moving) {
  if (stop.light.signalized) return isGreenForRoute(stop.light, stop.roadId, seconds);
  if (stop.roadId === stop.light.eastRoadId) return true;

  return !moving.some(
    (other) =>
      other !== vehicle &&
      currentRoadId(other) === stop.light.eastRoadId &&
      Math.hypot(other.container.x - stop.light.x, other.container.y - stop.light.y) <
        220,
  );
}

function positionAlongRoute(route, distance) {
  let low = 1;
  let high = route.points.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (route.points[middle].distance < distance) low = middle + 1;
    else high = middle;
  }
  const end = route.points[low];
  const start = route.points[low - 1];
  const segment = end.distance - start.distance || 1;
  const ratio = (distance - start.distance) / segment;
  return {
    x: start.x + (end.x - start.x) * ratio,
    y: start.y + (end.y - start.y) * ratio,
    angle: Math.atan2(end.y - start.y, end.x - start.x),
  };
}

function drawVehicle(layer, vehicle, route, routeId, stops) {
  const container = new Container();
  const bodyColor = colorToNumber(vehicle.color);
  const isBus = vehicle.type === "bus";
  const isTruck = vehicle.type === "truck";
  const length = isBus ? 76 : isTruck ? 58 : 42;
  const height = isBus ? 26 : 19;
  const body = new Graphics()
    .roundRect(-length / 2, -height / 2, length, height, 5)
    .fill(bodyColor);
  const glass = new Graphics()
    .roundRect(-length * 0.32, -height * 0.34, length * 0.3, height * 0.68, 2)
    .fill(0x19303b);
  const wheels = new Graphics()
    .circle(-length * 0.28, height / 2, 3)
    .fill(0x111111)
    .circle(length * 0.28, height / 2, 3)
    .fill(0x111111);
  container.addChild(body, glass, wheels);
  if (vehicle.type === "taxi") {
    container.addChild(
      new Graphics().roundRect(-5, -height / 2 - 4, 12, 5, 2).fill(0xf6d84b),
    );
  }
  layer.addChild(container);
  return {
    container,
    route,
    routeId,
    stops,
    length,
    distance: Math.random() * route.length,
    cruiseSpeed: 42 + Math.random() * 38,
    speed: 42 + Math.random() * 38,
  };
}

function drawVehicles(layer) {
  const routeCache = new Map();
  const moving = vehicles.map((vehicle) => {
    const reverse = vehicle.route.endsWith("-reverse");
    const routeId = vehicle.route.replace("-reverse", "");
    const routeData = roadRoutes.find((item) => item.id === routeId);
    const key = `${routeId}-${reverse}`;
    if (!routeCache.has(key))
      routeCache.set(key, makeRouteSamples(routeData, reverse, -9));
    const route = routeCache.get(key);
    return drawVehicle(layer, vehicle, route, routeId, getTrafficStops(route, routeId));
  });

  for (let index = 0; index < moving.length; index += 1) {
    const vehicle = moving[index];
    let candidate = vehicle.distance;
    for (let attempt = 0; attempt < 80; attempt += 1) {
      candidate = Math.random() * vehicle.route.length;
      const point = positionAlongRoute(vehicle.route, candidate);
      const overlaps = moving.slice(0, index).some((other) => {
        const otherPoint = positionAlongRoute(other.route, other.distance);
        const minDistance = Math.max(38, (vehicle.length + other.length) * 0.42);
        return Math.hypot(point.x - otherPoint.x, point.y - otherPoint.y) < minDistance;
      });
      if (!overlaps) break;
    }
    vehicle.distance = candidate;
    const point = positionAlongRoute(vehicle.route, candidate);
    vehicle.container.position.set(point.x, point.y);
    vehicle.container.rotation = point.angle;
  }

  function tick(ticker, seconds) {
    const elapsed = ticker.deltaMS / 1000;
    const advances = moving.map((vehicle) => {
      let targetSpeed = vehicle.cruiseSpeed;
      for (const stop of vehicle.stops) {
        const distanceAhead =
          (stop.distance - vehicle.distance + vehicle.route.length) %
          vehicle.route.length;
        if (distanceAhead < 62 && !canProceed(stop, vehicle, seconds, moving)) {
          targetSpeed = Math.min(targetSpeed, Math.max(0, (distanceAhead - 14) * 1.8));
        }
      }
      vehicle.speed += (targetSpeed - vehicle.speed) * Math.min(1, elapsed * 3.5);
      let advance = vehicle.speed * elapsed;
      for (const stop of vehicle.stops) {
        const distanceAhead =
          (stop.distance - vehicle.distance + vehicle.route.length) %
          vehicle.route.length;
        if (
          distanceAhead < advance + 14 &&
          !canProceed(stop, vehicle, seconds, moving)
        ) {
          advance = Math.max(0, distanceAhead - 14);
          vehicle.speed = 0;
        }
      }
      return advance;
    });

    for (let first = 0; first < moving.length; first += 1) {
      for (let second = first + 1; second < moving.length; second += 1) {
        const a = moving[first];
        const b = moving[second];
        if (
          a.routeId !== b.routeId ||
          a.route.isReverse !== b.route.isReverse ||
          a.route.length !== b.route.length
        )
          continue;
        const gap = (b.distance - a.distance + a.route.length) % a.route.length;
        if (gap < a.route.length / 2) {
          const safeGap = (a.length + b.length) * 0.44;
          const allowed = Math.max(0, gap - safeGap + advances[second]);
          advances[first] = Math.min(advances[first], allowed);
        } else {
          const safeGap = (a.length + b.length) * 0.44;
          const reverseGap = a.route.length - gap;
          const allowed = Math.max(0, reverseGap - safeGap + advances[first]);
          advances[second] = Math.min(advances[second], allowed);
        }
      }
    }

    for (let index = 0; index < moving.length; index += 1) {
      const vehicle = moving[index];
      if (elapsed > 0 && advances[index] < vehicle.speed * elapsed)
        vehicle.speed = advances[index] / elapsed;
      vehicle.distance = (vehicle.distance + advances[index]) % vehicle.route.length;
      const point = positionAlongRoute(vehicle.route, vehicle.distance);
      vehicle.container.position.set(point.x, point.y);
      vehicle.container.rotation = point.angle;
    }
  }

  return { tick, moving };
}

export async function createCityScene(host, initialState) {
  const app = new Application();
  await app.init({
    resizeTo: host,
    backgroundAlpha: 0,
    antialias: false,
    autoDensity: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    preference: "webgl",
    powerPreference: "high-performance",
  });
  host.appendChild(app.canvas);
  app.canvas.setAttribute("aria-label", "Carte 2.5D interactive du Grand Rabat");
  app.canvas.style.touchAction = "none";
  app.canvas.style.display = "block";

  const camera = new Container();
  const map = new Container();
  camera.addChild(map);
  app.stage.addChild(camera);

  drawCityGround(map);
  const vehicleLayer = new Container();
  vehicleLayer.zIndex = 20;
  map.addChild(vehicleLayer);
  const carMotion = drawVehicles(vehicleLayer);
  const furnitureLayer = new Container();
  furnitureLayer.zIndex = 30;
  map.addChild(furnitureLayer);
  drawStreetFurniture(furnitureLayer, buildings);
  const signalMotion = drawTrafficSignals(furnitureLayer, buildings);
  const buildingLayer = new Container();
  buildingLayer.zIndex = 40;
  buildingLayer.sortableChildren = true;
  map.addChild(buildingLayer);
  const buildingObjects = drawBuildings(buildingLayer, buildings);
  const sensorLayer = new Container();
  sensorLayer.zIndex = 50;
  map.addChild(sensorLayer);
  drawSensorPins(sensorLayer, buildings);
  const alertLayer = new Graphics();
  alertLayer.zIndex = 60;
  function updateAlerts(alerts) {
    alertLayer.clear();
    alerts.forEach((_, index) => {
      const x = 3600 - index * 45;
      const y = 770 + index * 36;
      alertLayer.circle(x, y, 17).fill({ color: 0xff665e, alpha: 0.25 });
      alertLayer.circle(x, y, 7).fill(0xff6c61).stroke({ color: 0xffffff, width: 2 });
    });
  }
  updateAlerts(initialState.alerts);
  map.addChild(alertLayer);
  map.sortableChildren = true;
  camera.sortableChildren = true;

  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let pointerStart = null;
  let frame = 0;
  let pendingPan = null;
  let hoveredTag = "";
  let lastScreenWidth = 0;
  let lastScreenHeight = 0;

  function fitScale() {
    return Math.min(app.screen.width / CITY_WIDTH, app.screen.height / CITY_HEIGHT);
  }

  function updateCamera() {
    const scale = fitScale() * zoom;
    camera.scale.set(scale);
    camera.position.set(
      (app.screen.width - CITY_WIDTH * scale) / 2 + panX,
      (app.screen.height - CITY_HEIGHT * scale) / 2 + panY,
    );
    lastScreenWidth = app.screen.width;
    lastScreenHeight = app.screen.height;
  }

  function publishZoom() {
    initialState.onZoom?.(zoom);
  }

  function zoomAt(
    factor,
    pointX = app.screen.width / 2,
    pointY = app.screen.height / 2,
  ) {
    const oldScale = fitScale() * zoom;
    const worldX = (pointX - camera.x) / oldScale;
    const worldY = (pointY - camera.y) / oldScale;
    zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom * factor));
    const newScale = fitScale() * zoom;
    panX = pointX - worldX * newScale - (app.screen.width - CITY_WIDTH * newScale) / 2;
    panY =
      pointY - worldY * newScale - (app.screen.height - CITY_HEIGHT * newScale) / 2;
    updateCamera();
    publishZoom();
  }

  function toWorld(clientX, clientY) {
    const rect = app.canvas.getBoundingClientRect();
    const screenX = clientX - rect.left;
    const screenY = clientY - rect.top;
    const scale = fitScale() * zoom;
    return {
      x: (screenX - camera.x) / scale,
      y: (screenY - camera.y) / scale,
      screenX,
      screenY,
    };
  }

  function applyPan() {
    frame = 0;
    if (!pendingPan) return;
    panX = pendingPan.x;
    panY = pendingPan.y;
    pendingPan = null;
    updateCamera();
  }

  function onPointerDown(event) {
    if (event.button !== 0) return;
    pointerStart = { x: event.clientX, y: event.clientY, panX, panY, moved: false };
    app.canvas.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (pointerStart) {
      const dx = event.clientX - pointerStart.x;
      const dy = event.clientY - pointerStart.y;
      if (!pointerStart.moved && Math.hypot(dx, dy) < 2) return;
      if (!pointerStart.moved) initialState.onSelectAsset?.("");
      pointerStart.moved = true;
      pendingPan = { x: pointerStart.panX + dx, y: pointerStart.panY + dy };
      if (!frame) frame = requestAnimationFrame(applyPan);
      app.canvas.style.cursor = "grabbing";
      return;
    }
    const point = toWorld(event.clientX, event.clientY);
    const sensorHit = hitTestDemoTrafficSensor(point.x, point.y);
    const hit = hitTestBuilding(buildingObjects, point.x, point.y);
    const nextTag = hit?.tag ?? "";
    if (nextTag !== hoveredTag) {
      hoveredTag = nextTag;
      updateBuildingSelection(
        buildingObjects,
        initialState.selectedRef.current,
        hoveredTag,
      );
    }
    app.canvas.style.cursor = sensorHit || hit ? "pointer" : "grab";
  }

  function onPointerUp(event) {
    if (!pointerStart) return;
    if (frame) {
      cancelAnimationFrame(frame);
      applyPan();
    }
    if (!pointerStart.moved) {
      const point = toWorld(event.clientX, event.clientY);
      const sensorHit = hitTestDemoTrafficSensor(point.x, point.y);
      const hit = hitTestBuilding(buildingObjects, point.x, point.y);
      if (sensorHit) {
        initialState.onSelectSensor?.(sensorHit);
      } else {
        initialState.onSelectSensor?.(null);
        initialState.onSelectAsset?.(
          hit?.tag === initialState.selectedRef.current ? "" : (hit?.tag ?? ""),
        );
      }
    }
    pointerStart = null;
    app.canvas.style.cursor = hoveredTag ? "pointer" : "grab";
  }

  function onWheel(event) {
    event.preventDefault();
    const rect = app.canvas.getBoundingClientRect();
    zoomAt(
      event.deltaY < 0 ? 1.12 : 0.89,
      event.clientX - rect.left,
      event.clientY - rect.top,
    );
  }

  app.canvas.addEventListener("pointerdown", onPointerDown);
  app.canvas.addEventListener("pointermove", onPointerMove);
  app.canvas.addEventListener("pointerup", onPointerUp);
  app.canvas.addEventListener("pointercancel", onPointerUp);
  app.canvas.addEventListener("wheel", onWheel, { passive: false });
  app.ticker.add((ticker) => {
    if (app.screen.width !== lastScreenWidth || app.screen.height !== lastScreenHeight)
      updateCamera();
    const seconds = performance.now() / 1000;
    signalMotion.update(seconds);
    carMotion.tick(ticker, seconds);
  });
  updateCamera();
  updateBuildingSelection(buildingObjects, initialState.selectedRef.current);

  return {
    app,
    zoomBy: (factor) => zoomAt(factor),
    reset: () => {
      zoom = 1;
      panX = 0;
      panY = 0;
      updateCamera();
      publishZoom();
    },
    select: (tag) => updateBuildingSelection(buildingObjects, tag, hoveredTag),
    updateAlerts,
    destroy: () => {
      if (frame) cancelAnimationFrame(frame);
      app.canvas.removeEventListener("pointerdown", onPointerDown);
      app.canvas.removeEventListener("pointermove", onPointerMove);
      app.canvas.removeEventListener("pointerup", onPointerUp);
      app.canvas.removeEventListener("pointercancel", onPointerUp);
      app.canvas.removeEventListener("wheel", onWheel);
      app.destroy({ removeView: true }, { children: true });
    },
  };
}
