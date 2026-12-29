import { useEffect, useState } from "react";
import { Activity, Building2, Coins, Radio, RefreshCw, ShieldCheck } from "lucide-react";
import CityMap from "./city/CityMap.jsx";
import WalletWorkbench from "./components/WalletWorkbench.jsx";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

function shortAddress(address) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

function Metric({ icon: Icon, label, value, note }) {
  return (
    <article className="metric-card">
      <span className="metric-icon"><Icon size={17} /></span>
      <small>{label}</small>
      <strong>{value}</strong>
      <span className="metric-note">{note}</span>
    </article>
  );
}

export default function App() {
  const [account, setAccount] = useState("");
  const [walletOpen, setWalletOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [selectedAsset, setSelectedAsset] = useState("");
  const [metrics, setMetrics] = useState(null);
  const [events, setEvents] = useState([]);
  const [apiState, setApiState] = useState("Connexion API en attente");
  const [refreshing, setRefreshing] = useState(false);

  async function connectWallet() {
    if (!window.ethereum) throw new Error("MetaMask doit être installé.");
    const [connected] = await window.ethereum.request({ method: "eth_requestAccounts" });
    const chainId = await window.ethereum.request({ method: "eth_chainId" });
    if (Number(BigInt(chainId)) !== 1337) {
      throw new Error("Sélectionne Civitas Besu local (chain ID 1337) dans MetaMask.");
    }
    setAccount(connected);
    setNotice("");
  }

  async function refreshDashboard() {
    setRefreshing(true);
    try {
      const [metricsResponse, eventsResponse] = await Promise.all([
        fetch(`${API}/api/metrics`),
        fetch(`${API}/api/events?limit=8`),
      ]);
      if (!metricsResponse.ok || !eventsResponse.ok) throw new Error("API indisponible");
      const [nextMetrics, eventPage] = await Promise.all([
        metricsResponse.json(),
        eventsResponse.json(),
      ]);
      setMetrics(nextMetrics);
      setEvents(eventPage.items || []);
      setApiState("Données API en direct");
    } catch {
      setApiState("API indisponible · démarre les services Civitas");
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    if (!account) return undefined;
    void refreshDashboard();
    const timer = window.setInterval(() => void refreshDashboard(), 10_000);
    const onAccountsChanged = (accounts) => {
      setAccount(accounts[0] || "");
      setWalletOpen(false);
    };
    window.ethereum?.on?.("accountsChanged", onAccountsChanged);
    return () => {
      window.clearInterval(timer);
      window.ethereum?.removeListener?.("accountsChanged", onAccountsChanged);
    };
  }, [account]);

  if (!account) {
    return (
      <main className="connect-screen">
        <section className="connect-card">
          <span className="eyebrow">RÉSEAU URBAIN · QBFT</span>
          <div className="connect-mark"><Building2 size={26} /></div>
          <h1>Civitas</h1>
          <p>Connecte ton portefeuille au réseau Besu local pour ouvrir le tableau de bord de la ville.</p>
          <button className="primary-button" onClick={() => connectWallet().catch((error) => setNotice(error.message))}>
            Connecter MetaMask
          </button>
          {notice && <p className="connect-error" role="alert">{notice}</p>}
          <small>Réseau requis : Civitas Besu local · chain ID 1337</small>
        </section>
      </main>
    );
  }

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <div>
          <span className="eyebrow">CIVITAS · RÉSEAU URBAIN QBFT</span>
          <h1>Vue d’ensemble</h1>
        </div>
        <div className="header-actions">
          <span className="api-status"><i />{apiState}</span>
          <button className="account-button" onClick={() => connectWallet().catch((error) => setNotice(error.message))}>{shortAddress(account)}</button>
          <button className="primary-button" onClick={() => setWalletOpen(true)}>Soumettre un événement</button>
        </div>
      </header>

      <section className="metrics-grid" aria-label="Indicateurs du réseau">
        <Metric icon={Activity} label="ÉVÉNEMENTS VALIDÉS" value={metrics?.events ?? "—"} note="enregistrés par l’API" />
        <Metric icon={Radio} label="ACTIVITÉ RÉCENTE" value={metrics?.events_last_minute ?? "—"} note="événements · dernière minute" />
        <Metric icon={ShieldCheck} label="RÉPUTATION MOYENNE" value={metrics ? `${metrics.reputation}/100` : "—"} note={`${metrics?.reputation_actors ?? 0} acteurs évalués`} />
        <Metric icon={Coins} label="RÉCOMPENSES CIV" value={metrics?.reward_requests ?? "—"} note="demandes de récompense" />
      </section>

      <section className="city-section">
        <div className="section-heading">
          <div><h2>Jumeau numérique urbain</h2><p>Sélectionne un bâtiment ou un capteur pour consulter son interaction.</p></div>
          <button className="refresh-button" disabled={refreshing} onClick={() => void refreshDashboard()}><RefreshCw size={15} /> Actualiser</button>
        </div>
        <div className="city-card">
          <CityMap
            selected={selectedAsset}
            onSelectAsset={setSelectedAsset}
            onSensorAction={(message) => { setNotice(message); void refreshDashboard(); }}
          />
        </div>
      </section>

      <section className="activity-card">
        <div className="section-heading">
          <div><h2>Activité récente</h2><p>{events.length} événement(s) chargé(s) depuis l’API</p></div>
          <span className="activity-live"><i /> Mise à jour toutes les 10 secondes</span>
        </div>
        {events.length ? (
          <div className="activity-list">
            {events.map((event, index) => (
              <article className="activity-row" key={event.id || `${event.actor_id}-${index}`}>
                <span className="activity-domain"><Radio size={14} /></span>
                <div><strong>{event.title || `Événement ${event.domain}`}</strong><small>{event.actor_id} · {event.asset_id} · {event.consensus}</small></div>
                <span className={`chain-pill ${event.chain_status || "pending"}`}>{event.chain_status || "en attente"}</span>
              </article>
            ))}
          </div>
        ) : <p className="empty-activity">Aucun événement chargé. L’API doit être active pour afficher l’historique.</p>}
      </section>
      {notice && <div className="dashboard-notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")}>Fermer</button></div>}
      {walletOpen && <WalletWorkbench account={account} initialMode="event" onClose={() => setWalletOpen(false)} onComplete={(message) => { setNotice(message); setWalletOpen(false); void refreshDashboard(); }} />}
    </main>
  );
}
