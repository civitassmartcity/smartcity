import { useEffect, useState } from "react";
import { Activity, BarChart3, Building2, Coins, FlaskConical, Radio, Vote } from "lucide-react";
import AllActivities from "./components/AllActivities.jsx";
import AssetRegistry from "./components/AssetRegistry.jsx";
import CitizenEconomy from "./components/CitizenEconomy.jsx";
import DomainStudySimulator from "./components/DomainStudySimulator.jsx";
import GovernancePanel from "./components/GovernancePanel.jsx";
import NetworkPanel from "./components/NetworkPanel.jsx";
import StatsGrid from "./components/StatsGrid.jsx";
import CityMap from "./city/CityMap.jsx";
import WalletWorkbench from "./components/WalletWorkbench.jsx";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";
const DOMAIN_COLORS = { mobilite: "blue", energie: "amber", securite: "purple", environnement: "green" };
const PAGES = [
  { id: "overview", title: "Vue d’ensemble", icon: BarChart3 },
  { id: "activities", title: "Activité", icon: Activity },
  { id: "network", title: "Réseaux", icon: Radio },
  { id: "assets", title: "Infrastructures", icon: Building2 },
  { id: "economy", title: "Économie CIV", icon: Coins },
  { id: "studies", title: "Études de cas", icon: FlaskConical },
  { id: "governance", title: "Gouvernance", icon: Vote },
];

function shortAddress(address) {
  return address.slice(0, 6) + "…" + address.slice(-4);
}

export default function App() {
  const [account, setAccount] = useState("");
  const [walletOpen, setWalletOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [view, setView] = useState("overview");
  const [selectedAsset, setSelectedAsset] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("");
  const [metrics, setMetrics] = useState(null);
  const [events, setEvents] = useState([]);
  const [networks, setNetworks] = useState([]);
  const [apiState, setApiState] = useState("Connexion API en attente");
  const [refreshing, setRefreshing] = useState(false);

  async function connectWallet() {
    if (!window.ethereum) throw new Error("MetaMask doit être installé.");
    const [connected] = await window.ethereum.request({ method: "eth_requestAccounts" });
    const chainId = await window.ethereum.request({ method: "eth_chainId" });
    if (Number(BigInt(chainId)) !== 1337) throw new Error("Sélectionne Civitas Besu local (chain ID 1337).");
    setAccount(connected);
    setNotice("");
  }

  async function refreshDashboard() {
    setRefreshing(true);
    try {
      const responses = await Promise.all([
        fetch(API + "/api/metrics"),
        fetch(API + "/api/events?limit=8"),
        fetch(API + "/api/networks"),
      ]);
      const bodies = await Promise.all(responses.map((response) => response.json()));
      const failed = responses.findIndex((response) => !response.ok);
      if (failed >= 0) throw new Error(bodies[failed].detail || "API indisponible");
      setMetrics(bodies[0]);
      setEvents(bodies[1].items || []);
      setNetworks((bodies[2] || []).map((domain) => ({
        ...domain,
        color: DOMAIN_COLORS[domain.id] || "blue",
        latency: domain.latency_ms,
      })));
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
          <p>Connecte ton portefeuille au réseau Besu local pour ouvrir les services de la ville.</p>
          <button className="primary-button" onClick={() => connectWallet().catch((error) => setNotice(error.message))}>Connecter MetaMask</button>
          {notice && <p className="connect-error" role="alert">{notice}</p>}
          <small>Réseau requis : Civitas Besu local · chain ID 1337</small>
        </section>
      </main>
    );
  }

  function renderPage() {
    if (view === "activities") return <AllActivities key={selectedDomain} initialDomain={selectedDomain} />;
    if (view === "network") return <NetworkPanel domains={networks} onSelectDomain={(name) => { setSelectedDomain(name); setView("activities"); }} onNotice={() => { setNotice("Actualisation des domaines demandée."); void refreshDashboard(); }} />;
    if (view === "assets") return <AssetRegistry />;
    if (view === "economy") return <CitizenEconomy account={account} />;
    if (view === "studies") return <DomainStudySimulator />;
    if (view === "governance") return <GovernancePanel account={account} />;
    return (
      <>
        <StatsGrid metrics={metrics || {}} />
        <section className="city-section">
          <div className="section-heading">
            <div><h2>Jumeau numérique urbain</h2><p>Carte interactive, infrastructures et capteurs connectés.</p></div>
            <button className="refresh-button" disabled={refreshing} onClick={() => void refreshDashboard()}>Actualiser</button>
          </div>
          <div className="city-card"><CityMap selected={selectedAsset} onSelectAsset={setSelectedAsset} onSensorAction={(message) => { setNotice(message); void refreshDashboard(); }} /></div>
        </section>
        <section className="activity-card">
          <div className="section-heading"><div><h2>Activité récente</h2><p>{events.length} événement(s) récents</p></div><button className="refresh-button" onClick={() => setView("activities")}>Voir l’historique</button></div>
          {events.length ? <div className="activity-list">{events.map((event, index) => (
            <article className="activity-row" key={event.id || event.actor_id + index}>
              <span className="activity-domain"><Radio size={14} /></span>
              <div><strong>{event.title || "Événement " + event.domain}</strong><small>{event.actor_id} · {event.asset_id} · {event.consensus}</small></div>
              <span className={"chain-pill " + (event.chain_status || "pending")}>{event.chain_status || "en attente"}</span>
            </article>
          ))}</div> : <p className="empty-activity">Aucun événement chargé depuis l’API.</p>}
        </section>
      </>
    );
  }

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <div><span className="eyebrow">CIVITAS · RÉSEAU URBAIN QBFT</span><h1>{PAGES.find((page) => page.id === view)?.title}</h1></div>
        <div className="header-actions">
          <span className="api-status"><i />{apiState}</span>
          <button className="account-button" onClick={() => connectWallet().catch((error) => setNotice(error.message))}>{shortAddress(account)}</button>
          <button className="primary-button" onClick={() => setWalletOpen(true)}>Soumettre un événement</button>
        </div>
      </header>
      <nav className="dashboard-nav" aria-label="Pages Civitas">
        {PAGES.map(({ id, title, icon: Icon }) => <button key={id} className={view === id ? "active" : ""} onClick={() => setView(id)}><Icon size={14} />{title}</button>)}
      </nav>
      {renderPage()}
      {notice && <div className="dashboard-notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")}>Fermer</button></div>}
      {walletOpen && <WalletWorkbench account={account} initialMode="event" onClose={() => setWalletOpen(false)} onComplete={(message) => { setNotice(message); setWalletOpen(false); void refreshDashboard(); }} />}
    </main>
  );
}
