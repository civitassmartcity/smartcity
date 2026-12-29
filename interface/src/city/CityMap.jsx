import { useRef, useState } from "react";
import { CircleDot, Minus, Plus, Radio, RotateCcw } from "lucide-react";
import { buildings, sensorColors, sensors, vehicles } from "../data/city.js";
import PixiCityScene from "./PixiCityScene.jsx";
import TrafficSensorControl from "../components/TrafficSensorControl.jsx";
import EnergySensorControl from "../components/EnergySensorControl.jsx";

export default function CityMap({ selected, onSelectAsset, onSensorAction }) {
  const sceneRef = useRef(null);
  const zoomLabelRef = useRef(null);
  const [selectedSensor, setSelectedSensor] = useState(null);

  function updateZoomLabel(zoom) {
    if (zoomLabelRef.current) zoomLabelRef.current.textContent = `${zoom.toFixed(2)}×`;
  }

  return (
    <div className="city-wrap">
      <div className="city-topline">
        <div>
          <span className="eyebrow">
            JUMEAU NUMÉRIQUE <i className="live-dot" /> EN DIRECT
          </span>
          <h2>
            Grand Rabat <span>·</span> Ville intelligente
          </h2>
        </div>
        <div className="map-tools">
          <span>
            <CircleDot size={13} /> {buildings.length} bâtiments
          </span>
          <span>
            <Radio size={13} /> {sensors.length} capteurs
          </span>
          <span className="vehicle-count">{vehicles.length} véhicules</span>
        </div>
      </div>

      <div className="map-viewport">
        <div className="map-grid" />
        {selectedSensor && (
          selectedSensor.type === "energy" ? (
            <EnergySensorControl key={selectedSensor.id} sensorId={selectedSensor.id} onClose={() => setSelectedSensor(null)} onAction={onSensorAction} />
          ) : (
            <TrafficSensorControl key={selectedSensor.id} sensorId={selectedSensor.id} onClose={() => setSelectedSensor(null)} onAction={onSensorAction} />
          )
        )}
        <PixiCityScene
          ref={sceneRef}
          selected={selected}
          alerts={[]}
          onSelectAsset={onSelectAsset}
          onSelectSensor={setSelectedSensor}
          onZoom={updateZoomLabel}
        />
        <div className="zoom-controls" aria-label="Contrôles de zoom">
          <button onClick={() => sceneRef.current?.zoomBy(1.2)} aria-label="Zoom avant">
            <Plus size={16} />
          </button>
          <span ref={zoomLabelRef}>1.00×</span>
          <button
            onClick={() => sceneRef.current?.zoomBy(0.84)}
            aria-label="Zoom arrière"
          >
            <Minus size={16} />
          </button>
          <button
            onClick={() => sceneRef.current?.reset()}
            aria-label="Réinitialiser la carte"
          >
            <RotateCcw size={14} />
          </button>
        </div>
        <div className="map-legend">
          <span>➜ Sens unique</span>
          <span>
            <i style={{ "--dot": "#f0bd57" }} /> Acteurs clés
          </span>
          <span>
            <i style={{ "--dot": sensorColors.traffic }} /> Mobilité
          </span>
          <span>
            <i style={{ "--dot": sensorColors.energy }} /> Énergie
          </span>
          <span>
            <i style={{ "--dot": sensorColors.waste }} /> Environnement
          </span>
          <span>
            <i style={{ "--dot": sensorColors.alert }} /> Sécurité
          </span>
          <span>🚦 Feux</span>
          <span>♻ Bacs</span>
        </div>
        <div className="map-scale">
          <span className="sensor-map-hint">Capteur trafic turquoise MOB-008 · compteur énergie ambre ENE-004 : sélectionner pour simuler</span>
          GLISSER POUR DÉPLACER <span>·</span> MOLETTE POUR ZOOMER
        </div>
      </div>
    </div>
  );
}
