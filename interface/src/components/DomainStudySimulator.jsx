import { useState } from "react";
import { Activity, CarFront, Leaf, ShieldAlert, Zap } from "lucide-react";
import "../styles/domain-study.css";

const STUDIES = [
  { id: "mobilite", name: "Mobilité", asset: "MOB-008", icon: CarFront },
  { id: "energie", name: "Énergie", asset: "ENE-004", icon: Zap },
  { id: "environnement", name: "Environnement", asset: "ENV-006", icon: Leaf },
  { id: "securite", name: "Sécurité", asset: "SEC-012", icon: ShieldAlert },
];

const INITIAL = {
  mobilite: { vehicles: 650, speed: 22 },
  energie: { consumption: 450, baseline: 120 },
  environnement: { pollution: 42, pm25: 8.4 },
  securite: { severity: "critical" },
};

function evaluate(domain, values) {
  if (domain === "mobilite") {
    if (values.vehicles >= 900) return { level: "critique", reason: "Volume de circulation très élevé." };
    if (values.vehicles >= 600 && values.speed < 25) return { level: "sensible", reason: "Circulation dense avec vitesse moyenne réduite." };
    return { level: "routine", reason: "Mesures dans la plage de circulation habituelle." };
  }
  if (domain === "energie") {
    const change = ((values.consumption - values.baseline) / Math.max(values.baseline, 1)) * 100;
    if (change >= 200) return { level: "critique", reason: "Consommation supérieure d’au moins 200 % à la référence." };
    if (change >= 50) return { level: "sensible", reason: "Consommation supérieure d’au moins 50 % à la référence." };
    return { level: "routine", reason: "Consommation proche de la référence." };
  }
  if (domain === "environnement") {
    if (values.pm25 >= 100 || values.pollution >= 200) return { level: "critique", reason: "Indice environnemental très élevé." };
    if (values.pm25 >= 35 || values.pollution >= 100) return { level: "sensible", reason: "Mesure environnementale au-dessus du niveau courant." };
    return { level: "routine", reason: "Mesure environnementale dans la plage de référence." };
  }
  return values.severity === "critical"
    ? { level: "critique", reason: "Incident déclaré critique; validation renforcée requise." }
    : values.severity === "high"
      ? { level: "sensible", reason: "Incident important à confirmer." }
      : { level: "routine", reason: "Signalement de sécurité courant." };
}

function Field({ label, value, onChange, suffix = "" }) {
  return (
    <label className="study-field">
      <span>{label}</span>
      <div><input type="number" min="0" value={value} onChange={(event) => onChange(Number(event.target.value))} /><small>{suffix}</small></div>
    </label>
  );
}

export default function DomainStudySimulator() {
  const [domain, setDomain] = useState("mobilite");
  const [values, setValues] = useState(INITIAL);
  const [result, setResult] = useState(null);
  const active = STUDIES.find((item) => item.id === domain);
  const current = values[domain];
  const update = (field, value) => {
    setValues((previous) => ({ ...previous, [domain]: { ...previous[domain], [field]: value } }));
    setResult(null);
  };
  const run = () => setResult({ domain, ...evaluate(domain, current) });

  return (
    <section className="study-page">
      <header className="study-heading">
        <span className="study-kicker">ÉTUDE DE CAS · MODE SIMULATION</span>
        <h1>Scénarios urbains</h1>
        <p>Teste la classification locale des quatre domaines et observe la politique applicative associée.</p>
      </header>
      <div className="study-domain-tabs">
        {STUDIES.map(({ id, name, icon: Icon }) => <button key={id} className={domain === id ? "active" : ""} onClick={() => { setDomain(id); setResult(null); }}><Icon size={15} />{name}</button>)}
      </div>
      <article className="study-case-card">
        <div className="study-case-title"><span><Activity size={16} /></span><div><strong>{active.name} · {active.asset}</strong><small>Entrées du scénario modifiables</small></div></div>
        <div className="study-input-grid">
          {domain === "mobilite" && <><Field label="Véhicules par heure" value={current.vehicles} suffix="véh./h" onChange={(value) => update("vehicles", value)} /><Field label="Vitesse moyenne" value={current.speed} suffix="km/h" onChange={(value) => update("speed", value)} /></>}
          {domain === "energie" && <><Field label="Consommation mesurée" value={current.consumption} suffix="kWh" onChange={(value) => update("consumption", value)} /><Field label="Référence habituelle" value={current.baseline} suffix="kWh" onChange={(value) => update("baseline", value)} /></>}
          {domain === "environnement" && <><Field label="Indice de pollution" value={current.pollution} suffix="/500" onChange={(value) => update("pollution", value)} /><Field label="PM2.5" value={current.pm25} suffix="µg/m³" onChange={(value) => update("pm25", value)} /></>}
          {domain === "securite" && <label className="study-field"><span>Gravité du signalement</span><select value={current.severity} onChange={(event) => update("severity", event.target.value)}><option value="routine">Courante</option><option value="high">Importante</option><option value="critical">Critique</option></select></label>}
        </div>
        <button className="study-run" onClick={run}>Évaluer le scénario</button>
        {result && <div className={"study-result " + result.level}><div><small>CRITICITÉ CALCULÉE</small><strong>{result.level}</strong></div><p>{result.reason}</p><span>{result.level === "critique" ? "BFT renforcé · quorum 2f+1" : result.level === "sensible" ? "BFT léger · quorum f+1" : "Round-Robin pondéré / PoA selon l’acteur"}</span></div>}
      </article>
      <p className="study-footnote">Cette évaluation est une démonstration locale. Elle ne signe pas et n’envoie pas d’événement à l’API ou à Besu. Pour une vraie mesure, utilise un capteur sur la carte.</p>
    </section>
  );
}
