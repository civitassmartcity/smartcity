import { ChevronDown, Globe2, MoreHorizontal } from "lucide-react";
import { navigationItems } from "../data/dashboard.js";

export default function Sidebar({
  activeSection,
  domains = [],
  isOpen,
  onNavigate,
  onSelectDomain,
  onNotice,
}) {
  return (
    <aside className={`sidebar ${isOpen ? "open" : ""}`}>
      <a className="brand" href="#overview">
        <span className="brand-mark" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span>
          <strong>CIVITAS</strong>
          <small>URBAN INFRASTRUCTURE</small>
        </span>
      </a>

      <button
        className="workspace"
        onClick={() => onNotice("Espace de travail · Rabat")}
      >
        <span className="workspace-icon">
          <Globe2 size={16} />
        </span>
        <span>
          <strong>Rabat · District Central</strong>
          <small>RÉSEAU PRINCIPAL</small>
        </span>
        <ChevronDown size={15} />
      </button>

      <p className="nav-label">ESPACE DE TRAVAIL</p>
      <nav className="primary-navigation" aria-label="Navigation principale">
        {navigationItems.map(({ label, icon: Icon }) => (
          <button
            className={`nav-item ${activeSection === label ? "active" : ""}`}
            key={label}
            onClick={() => onNavigate(label)}
          >
            <Icon size={17} />
            <span>{label}</span>
            {label === "Gouvernance" && <i className="nav-count">2</i>}
          </button>
        ))}
      </nav>

      <div className="nav-label network-label">
        <span>DOMAINES URBAINS</span>
        <button
          aria-label="À propos des domaines"
          onClick={() => onNotice("Quatre domaines logiques sur le réseau QBFT")}
        >
          <MoreHorizontal size={16} />
        </button>
      </div>
      <div className="network-list">
        {domains.map((domain) => (
          <button
            className="network-item"
            key={domain.id}
            onClick={() => onSelectDomain(domain.name)}
          >
            <i className={`network-dot ${domain.color}`} />
            <span>{domain.name}</span>
            <span className="network-tps">
              {domain.latency == null ? "—" : domain.latency} <small>ms</small>
            </span>
          </button>
        ))}
      </div>

      <div className="sidebar-bottom">
        <section className="validator-card" aria-label="État des validateurs QBFT">
          <div className="validator-head">
            <span>
              <i className="live-dot" /> Validateurs QBFT
            </span>
            <MoreHorizontal size={16} />
          </div>
          <div className="validator-id">
            <span className="avatar">QB</span>
            <span>
              <strong>{Math.max(0, ...domains.map((item) => item.online_validators ?? 0))}/4 validateurs en ligne</strong>
              <small>{domains.some((item) => item.connected) ? "Besu connecté" : "Réseau indisponible"}</small>
            </span>
          </div>
        </section>

        <button
          className="profile"
          onClick={() => onNotice("Profil administrateur de la ville")}
        >
          <span className="profile-avatar">SK</span>
          <span>
            <strong>Administrateur local</strong>
            <small>Réseau de démonstration</small>
          </span>
          <MoreHorizontal size={17} />
        </button>
      </div>
    </aside>
  );
}
