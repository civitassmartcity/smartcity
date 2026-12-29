import { useEffect, useRef, useState } from "react";
import { Activity, RotateCcw, X } from "lucide-react";

const READINGS = [438, 472, 519, 557, 612, 648];

export default function TrafficSensorControl({ sensorId, onClose, onAction }) {
  const timerRef = useRef(null);
  const runningRef = useRef(false);
  const [running, setRunning] = useState(false);
  const [reading, setReading] = useState(null);
  const [highReadings, setHighReadings] = useState(0);
  const [message, setMessage] = useState("Aucun portefeuille MetaMask requis pour cette simulation.");
  const [request, setRequest] = useState(null);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  function stop() {
    runningRef.current = false;
    setRunning(false);
    window.clearTimeout(timerRef.current);
  }

  function reset() {
    stop();
    setReading(null);
    setHighReadings(0);
    setRequest(null);
    setMessage("Aucun portefeuille MetaMask requis pour cette simulation.");
  }

  async function sendReading(value) {
    setMessage("Le capteur signe et transmet automatiquement l’événement…");
    const response = await fetch("http://localhost:8000/api/sensors/traffic/proposal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vehicles_per_hour: value }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.detail || `Erreur API (${response.status}).`);
    setRequest(result);
    setMessage(result.status === "accepted"
      ? "Événement du capteur enregistré et validé."
      : `Événement ajouté aux activités · ${result.approval_count ?? 0}/${result.approval_threshold ?? 1} validation requise.`);
    onAction?.(
      result.status === "accepted"
        ? `Événement trafic ajouté et validé · ${value} véhicules/heure.`
        : `Événement trafic ajouté aux activités · ${value} véhicules/heure · ${result.approval_count ?? 0}/${result.approval_threshold ?? 1} approbation requise.`,
    );
  }

  function start() {
    setMessage("Simulation démarrée…");
    setRequest(null);
    setReading(null);
    setHighReadings(0);
    runningRef.current = true;
    setRunning(true);
    let index = 0;
    let highCount = 0;
    const sample = async () => {
      if (!runningRef.current) return;
      const value = READINGS[index % READINGS.length];
      index += 1;
      highCount = value >= 600 ? highCount + 1 : 0;
      setReading(value);
      setHighReadings(highCount);
      if (highCount >= 2) {
        stop();
        try {
          await sendReading(value);
        } catch (error) {
          setMessage(error.message || "Impossible d’envoyer l’événement du capteur.");
        }
        return;
      }
      timerRef.current = window.setTimeout(sample, 1400);
    };
    void sample();
  }

  return (
    <section className={`traffic-sensor${running ? " is-running" : ""}`} aria-live="polite">
      <span className="traffic-sensor-icon"><Activity size={16} /></span>
      <div className="traffic-sensor-copy">
        <strong>CAPTEUR TRAFIC · {sensorId}</strong>
        <span>{running ? "Simulation en cours" : "Seuil : 600 véhicules/heure"}<i />{reading == null ? "En attente" : `${reading} véhicules/h`}</span>
        <small title={message}>{message}</small>
      </div>
      {running ? (
        <span className="traffic-sensor-progress">{Math.min(highReadings, 2)}/2 seuil</span>
      ) : request ? (
        <span className="traffic-sensor-progress">{request.status === "accepted" ? "Validé" : `${request.approval_count ?? 0}/${request.approval_threshold ?? 1}`}</span>
      ) : (
        <button className="traffic-sensor-action" onClick={start}>Démarrer</button>
      )}
      {!running && request && <button className="traffic-sensor-reset" onClick={start} aria-label="Relancer la simulation"><RotateCcw size={13} /></button>}
      {!running && <button className="traffic-sensor-reset" onClick={onClose || reset} aria-label="Fermer le capteur"><X size={14} /></button>}
    </section>
  );
}
