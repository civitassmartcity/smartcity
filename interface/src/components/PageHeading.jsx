import { ChevronDown, ShieldAlert } from "lucide-react";

export default function PageHeading({ filterOpen, onFilter, onAlert }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">
          VENDREDI 19 DÉCEMBRE 2026
          <span className="heading-sep">/</span>
          DISTRICT CENTRAL
        </div>
        <h1>
          Vue d’ensemble
          <span className="heading-live">
            <i className="live-dot" /> TEMPS RÉEL
          </span>
        </h1>
        <p>Un regard vivant sur les infrastructures et les services de votre ville.</p>
      </div>

      <div className="heading-actions">
        <button className="secondary-btn" onClick={onFilter}>
          Filtrer <ChevronDown size={14} />
        </button>
        <button className="primary-btn" onClick={onAlert}>
          <ShieldAlert size={15} /> Déclencher une alerte
        </button>
      </div>
    </div>
  );
}
