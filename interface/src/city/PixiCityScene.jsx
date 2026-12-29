import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

const PixiCityScene = forwardRef(function PixiCityScene(
  { selected, alerts, onSelectAsset, onSelectSensor, onZoom },
  ref,
) {
  const hostRef = useRef(null);
  const sceneRef = useRef(null);
  const selectedRef = useRef(selected);
  const alertsRef = useRef(alerts);
  const callbacksRef = useRef({ onSelectAsset, onSelectSensor, onZoom });

  selectedRef.current = selected;
  alertsRef.current = alerts;
  callbacksRef.current = { onSelectAsset, onSelectSensor, onZoom };

  useImperativeHandle(
    ref,
    () => ({
      zoomBy: (factor) => sceneRef.current?.zoomBy(factor),
      reset: () => sceneRef.current?.reset(),
    }),
    [],
  );

  useEffect(() => {
    let disposed = false;
    if (hostRef.current) hostRef.current.textContent = "Initialisation de la carte…";
    import("./pixi/createCityScene.js").then(({ createCityScene }) => createCityScene(hostRef.current, {
      selected: selectedRef.current,
      selectedRef,
      alerts: alertsRef.current,
      onSelectAsset: (tag) => callbacksRef.current.onSelectAsset(tag),
      onSelectSensor: (sensor) => callbacksRef.current.onSelectSensor?.(sensor),
      onZoom: (zoom) => callbacksRef.current.onZoom?.(zoom),
    })).then((scene) => {
      if (disposed) {
        scene.destroy();
        return;
      }
      hostRef.current.replaceChildren(scene.app.canvas);
      sceneRef.current = scene;
      callbacksRef.current.onZoom?.(1);
    }).catch((error) => {
      console.error("Pixi city scene could not start", error);
      if (!disposed && hostRef.current) {
        hostRef.current.textContent = "Impossible de charger la carte. Vérifiez la prise en charge WebGL du navigateur.";
      }
    });

    return () => {
      disposed = true;
      sceneRef.current?.destroy();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.select(selected);
  }, [selected]);

  useEffect(() => {
    sceneRef.current?.updateAlerts(alerts);
  }, [alerts]);

  return <div ref={hostRef} className="pixi-stage" />;
});

export default PixiCityScene;
