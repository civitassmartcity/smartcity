import { RefreshCw, Wifi } from "lucide-react";

function ValidatorBars() {
  return (
    <span className="node-bars" aria-hidden="true">
      {[6, 9, 11, 8, 10].map((height, index) => (
        <i key={index} style={{ height }} />
      ))}
    </span>
  );
}

export default function NetworkPanel({ domains, onSelectDomain, onNotice }) {
  return (
    <section className="panel network-panel">
      <div className="panel-heading">
        <div>
          <h2>Domaines urbains</h2>
      <p>État observé sur le réseau QBFT et règles applicatives par domaine.</p>
        </div>
        <button
          className="more-btn"
          aria-label="Actualiser les validateurs"
          onClick={() => onNotice("Synchronisation des validateurs demandée")}
        >
          <RefreshCw size={15} />
        </button>
      </div>

      <div className="network-table-head">
        <span>DOMAINE</span>
        <span>VALIDATEURS</span>
        <span>LATENCE*</span>
        <span>ÉTAT</span>
      </div>

      {domains.map((domain) => (
        <button
          className="network-row"
          key={domain.id}
          onClick={() => onSelectDomain(domain.name)}
        >
          <span className="network-name">
            <i className={`network-dot ${domain.color}`} />
            {domain.name}
          </span>
          <span className="node-count">
            <ValidatorBars />
            {domain.online_validators ?? 0}/{domain.validators} en ligne
          </span>
          <span className="latency">
            {domain.latency == null ? "—" : domain.latency} <small>ms</small>
          </span>
          <span className="health-pill">
            <i className={domain.connected ? "" : "offline"} />
            {domain.connected ? "Actif" : "Hors ligne"}
          </span>
        </button>
      ))}

      <div className="network-summary">
        <span>
          <i className="live-dot" /> <strong>{Math.max(0, ...domains.map((item) => item.online_validators ?? 0))}/4</strong> validateurs QBFT en ligne
        </span>
        <span>
          <Wifi size={12} /> QBFT partagé · latences illustratives
        </span>
      </div>
    </section>
  );
}
