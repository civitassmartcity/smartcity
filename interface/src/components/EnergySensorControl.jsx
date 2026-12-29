import { useEffect, useRef, useState } from "react";
import { Activity, RotateCcw, X, Zap } from "lucide-react";

const API = "http://localhost:8000/api";

export default function EnergySensorControl({ sensorId, onClose, onAction }) {
  const [consumption, setConsumption] = useState("450");
  const [baseline, setBaseline] = useState("120");
  const [voltage, setVoltage] = useState("220");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [health, setHealth] = useState(null);
  const [availabilityBusy, setAvailabilityBusy] = useState(false);
  const baselineInitialized = useRef(false);

  useEffect(() => {
    let active = true;
    const loadHealth = () => fetch(`${API}/sensors/energy/status`)
      .then((response) => response.json())
      .then((data) => {
        if (!active) return;
        setHealth(data);
        if (!baselineInitialized.current && data.historical_baseline_kwh) {
          setBaseline(String(data.historical_baseline_kwh));
          baselineInitialized.current = true;
        }
      })
      .catch(() => { if (active) setHealth(null); });
    void loadHealth();
    const timer = window.setInterval(loadHealth, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, [result]);

  async function submitReading() {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch(`${API}/sensors/energy/proposal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consumption_kwh: Number(consumption),
          usual_consumption_kwh: Number(baseline),
          voltage: Number(voltage),
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.detail || `Erreur API (${response.status}).`);
      const record = body.event?.event ? body.event : body;
      const event = record.event || record;
      const payload = event.payload || {};
      setResult({
        criticality: event.criticality || "routine",
        consensus: record.consensus || event.consensus || "",
        count: body.approval_count ?? 0,
        threshold: body.approval_threshold ?? 0,
        status: body.status || event.status || "awaiting_approval",
        payload,
      });
      onAction?.(
        `Mesure énergie envoyée · ${payload.consumption_kwh} kWh · criticité ${event.criticality} · ${body.approval_count ?? 0}/${body.approval_threshold ?? 0} approbation(s) requise(s).`,
      );
    } catch (submitError) {
      setError(submitError.message || "Échec de l’envoi du compteur.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleAvailability() {
    setAvailabilityBusy(true);
    setError("");
    try {
      const response = await fetch(`${API}/sensors/energy/availability`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: health?.enabled === false }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.detail || "Impossible de changer l’état du compteur.");
      setHealth(body);
      setResult(null);
      onAction?.(body.message || (body.enabled ? "Compteur ENE-004 rétabli." : "Compteur ENE-004 désactivé pour le test de panne."));
    } catch (toggleError) {
      setError(toggleError.message || "Impossible de changer l’état du compteur.");
    } finally {
      setAvailabilityBusy(false);
    }
  }

  function resetCase() {
    setConsumption("450");
    setBaseline("120");
    setVoltage("220");
    setResult(null);
    setError("");
  }

  return (
    <section className="energy-sensor" aria-live="polite">
      <header className="energy-sensor-heading">
        <span className="energy-sensor-icon"><Zap size={16} /></span>
        <div><strong>COMPTEUR ÉNERGIE · {sensorId}</strong><small>Mesure signée automatiquement par le service capteur de démonstration</small></div>
        <button className="energy-close" onClick={onClose} aria-label="Fermer le compteur"><X size={14} /></button>
      </header>

      <div className="energy-health">
        <i className={health?.status === "online" ? "online" : health?.status === "offline" ? "offline" : "unknown"} />
        {health?.status === "online" ? "Compteur en ligne" : health?.status === "offline" ? `Compteur silencieux depuis ${Math.round(health.seconds_since_last_reading)} s` : "Aucun historique accepté pour ce compteur"}
        {health && <span>Réputation {health.reputation}/100</span>}
      </div>
      {health?.recent_consumption_kwh?.length > 0 && (
        <div className="energy-history">
          <span>Historique accepté · kWh</span>
          <div>{[...health.recent_consumption_kwh].reverse().map((value, index) => <i key={`${index}-${value}`} title={`${value} kWh`} style={{ height: `${Math.max(5, Math.min(30, value / 15))}px` }} />)}</div>
          {health.historical_baseline_kwh && <small>Référence médiane actuelle : {health.historical_baseline_kwh} kWh</small>}
        </div>
      )}
      <button className={`energy-outage${health?.enabled === false ? " restore" : ""}`} disabled={availabilityBusy} onClick={toggleAvailability}>
        {availabilityBusy ? "Mise à jour…" : health?.enabled === false ? "Rétablir le compteur" : "Simuler une panne du compteur"}
      </button>

      <div className="energy-fields">
        <label>Consommation mesurée (kWh)<input type="number" min="0" value={consumption} onChange={(event) => setConsumption(event.target.value)} /></label>
        <label>Référence habituelle (kWh)<input type="number" min="0.01" value={baseline} onChange={(event) => setBaseline(event.target.value)} /></label>
        <label>Tension (V)<input type="number" min="0" max="500" value={voltage} onChange={(event) => setVoltage(event.target.value)} /></label>
      </div>
      <div className="energy-presets">
        <button onClick={() => setConsumption("120")}>Mesure normale · 120</button>
        <button onClick={() => setConsumption("450")}>Pic · 450</button>
        <button onClick={() => setConsumption("12000")}>Test valeur falsifiée · 12000</button>
      </div>
      <button className="energy-submit" disabled={busy || !consumption || Number(baseline) <= 0} onClick={submitReading}>
        <Activity size={14} /> {busy ? "Analyse et soumission…" : "Envoyer la mesure du compteur"}
      </button>

      {error && <p className="energy-error" role="alert">{error}</p>}
      {result && (
        <div className="energy-result">
          <strong>{result.payload.change_percent}% par rapport à la référence · criticité {result.criticality}</strong>
          <span>{result.consensus || "Règle de validation adaptative"} · {result.count}/{result.threshold} approbation(s)</span>
          <small>Réf. {result.payload.usual_consumption_kwh} kWh · écart compteur voisin {result.payload.peer_deviation_percent}% · réputation {result.payload.sensor_reputation}/100 · {result.payload.poisoning_suspected ? "donnée suspectée falsifiée" : result.payload.baseline_source}</small>
        </div>
      )}
      <button className="energy-reset" onClick={resetCase}><RotateCcw size={12} /> Réinitialiser les valeurs</button>
    </section>
  );
}
