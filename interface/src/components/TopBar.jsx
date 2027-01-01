import { ChevronDown, Menu, Search, ShieldAlert, Wallet } from "lucide-react";

export default function TopBar({
  section,
  status,
  walletAddress,
  civBalance,
  walletConnecting,
  onMenuClick,
  onAlert,
  onWallet,
  onNotice,
}) {
  return (
    <header className="topbar">
      <button className="mobile-menu" aria-label="Ouvrir la navigation" onClick={onMenuClick}>
        <Menu size={20} />
      </button>
      <div className="breadcrumb">
        <span>Rabat</span><span aria-hidden="true">/</span><strong>{section}</strong>
      </div>
      <div className="top-actions">
        <div className="status-pill"><i className="live-dot" />{status}</div>
        <button className="icon-btn" aria-label="Rechercher" onClick={() => onNotice("Recherche rapide bientôt disponible")}>
          <Search size={18} />
        </button>
        <button className="icon-btn notif-btn" aria-label="Créer une alerte" onClick={onAlert}>
          <i className="notif-dot" /><ShieldAlert size={18} />
        </button>
        <span className="top-divider" />
        <button className="wallet-btn" onClick={onWallet} disabled={walletConnecting}>
          <Wallet size={16} />
          <span>
            {walletConnecting
              ? "Connexion…"
              : walletAddress
                ? `${walletAddress.slice(0, 6)}…${walletAddress.slice(-4)}`
                : "Connecter MetaMask"}
          </span>
          {walletAddress && civBalance !== null && (
            <small className="wallet-civ-balance">
              {Number(civBalance).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} CIV
            </small>
          )}
          <ChevronDown size={13} />
        </button>
      </div>
    </header>
  );
}
