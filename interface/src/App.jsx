import { lazy, Suspense, useEffect, useState } from "react";
import { Check, ChevronRight, ExternalLink, Layers3 } from "lucide-react";
import ActivityPanel from "./components/ActivityPanel.jsx";
import AllActivities from "./components/AllActivities.jsx";
import AssetRegistry from "./components/AssetRegistry.jsx";
import CitizenEconomy from "./components/CitizenEconomy.jsx";
import EnergySensorControl from "./components/EnergySensorControl.jsx";
const DomainStudySimulator = lazy(() => import("./components/DomainStudySimulator.jsx"));
import GovernancePanel from "./components/GovernancePanel.jsx";
import NetworkPanel from "./components/NetworkPanel.jsx";
import PendingEventApprovalModal from "./components/PendingEventApprovalModal.jsx";
import ActionSuccessModal from "./components/ActionSuccessModal.jsx";
import PageHeading from "./components/PageHeading.jsx";
import Sidebar from "./components/Sidebar.jsx";
import StatsGrid from "./components/StatsGrid.jsx";
import TopBar from "./components/TopBar.jsx";
const CityMap = lazy(() => import("./city/CityMap.jsx"));
import WalletWorkbench from "./components/WalletWorkbench.jsx";
import { formatNumber } from "./data/dashboard.js";
import { useUrbanDashboard } from "./hooks/useUrbanDashboard.js";

const SHOW_ENERGY_CASE_ONLY = false;

function CitySection({ selectedAsset, onSelectAsset, alerts, onAlert, onOpenMap, account, onSensorAction }) {
  return (
    <>
      <div className="section-title">
        <div>
          <span className="section-icon">
            <Layers3 size={16} />
          </span>
          <div>
            <h2>Votre ville, en un coup d’œil</h2>
            <p>Infrastructures et données connectées en temps réel.</p>
          </div>
        </div>
        <button className="view-all" onClick={onOpenMap}>
          Jumeau numérique <ChevronRight size={15} />
        </button>
      </div>

      <section className="map-card">
        <Suspense fallback={<div className="map-loading">Chargement de la carte urbaine...</div>}>
          <CityMap
            selected={selectedAsset}
            onSelectAsset={onSelectAsset}
            alerts={alerts}
            onAlert={onAlert}
            account={account}
            onSensorAction={onSensorAction}
          />
        </Suspense>
        {selectedAsset && (
          <button
            className="asset-toast"
            onClick={() => onSelectAsset("")}
            aria-label="Fermer la fiche de l’actif"
          >
            <i className="asset-toast-dot" />
            <span>
              <strong>Actif · prototype</strong>
              <small>{selectedAsset} · référence ERC-721</small>
            </span>
            <span className="asset-view">
              Voir l’actif <ExternalLink size={12} />
            </span>
          </button>
        )}
      </section>
    </>
  );
}

function AppToast({ message }) {
  if (!message) {
    return null;
  }

  return (
    <div className="toast" role="status" aria-live="polite">
      <span className="toast-icon">
        <Check size={15} />
      </span>
      {message}
    </div>
  );
}

export default function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [walletMode, setWalletMode] = useState("event");
  const [walletAddress, setWalletAddress] = useState("");
  const [appEntered, setAppEntered] = useState(false);
  const [civBalance, setCivBalance] = useState(null);
  const [walletConnecting, setWalletConnecting] = useState(false);
  const [walletReady, setWalletReady] = useState(false);
  const [walletError, setWalletError] = useState("");
  const [approvalEvent, setApprovalEvent] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const dashboard = useUrbanDashboard();

  useEffect(() => {
    const ethereum = window.ethereum;
    if (!ethereum) {
      setWalletReady(true);
      return undefined;
    }
    ethereum.request({ method: "eth_accounts" }).then(async (accounts) => {
      const chainId = await ethereum.request({ method: "eth_chainId" });
      if (Number(BigInt(chainId)) === 1337 && accounts[0]) setWalletAddress(accounts[0]);
    }).catch(() => {}).finally(() => setWalletReady(true));
    const onAccountsChanged = async (accounts) => {
      try {
        const chainId = await ethereum.request({ method: "eth_chainId" });
        const isCivitasNetwork = Number(BigInt(chainId)) === 1337;
        setWalletAddress(isCivitasNetwork ? accounts[0] || "" : "");
        if (!isCivitasNetwork || !accounts[0]) setAppEntered(false);
      } catch {
        setWalletAddress("");
        setAppEntered(false);
      }
    };
    const onChainChanged = (chainId) => {
      if (Number(BigInt(chainId)) !== 1337) {
        setWalletAddress("");
        setAppEntered(false);
      }
      else ethereum.request({ method: "eth_accounts" }).then((accounts) => setWalletAddress(accounts[0] || ""));
    };
    ethereum.on?.("accountsChanged", onAccountsChanged);
    ethereum.on?.("chainChanged", onChainChanged);
    return () => {
      ethereum.removeListener?.("accountsChanged", onAccountsChanged);
      ethereum.removeListener?.("chainChanged", onChainChanged);
    };
  }, []);

  useEffect(() => {
    if (!walletAddress) {
      setCivBalance(null);
      return undefined;
    }
    let active = true;
    const loadBalance = async () => {
      try {
        const response = await fetch(`http://localhost:8000/api/economy/balance?address=${encodeURIComponent(walletAddress)}`);
        const body = await response.json();
        if (response.ok && active) setCivBalance(body.balance);
      } catch {
        if (active) setCivBalance(null);
      }
    };
    loadBalance();
    const timer = window.setInterval(loadBalance, 10_000);
    return () => { active = false; window.clearInterval(timer); };
  }, [walletAddress]);

  function navigateTo(section) {
    dashboard.setSection(section);
    setMobileMenuOpen(false);

    if (section !== "Vue d’ensemble") {
      dashboard.showNotice(`${section} · vue synthèse active`);
    }
  }

  function selectDomain(domain) {
    dashboard.setDomain(domain);
    dashboard.showNotice(`Filtre ${domain} activé`);
  }

  function toggleFilter() {
    dashboard.setFilterOpen((isOpen) => !isOpen);
    dashboard.setDomain("Tous les domaines");
  }

  function openWallet(mode = "event") {
    setWalletMode(mode);
    setWalletOpen(true);
  }

  async function connectWallet() {
    if (!window.ethereum) {
      setWalletError("MetaMask n’est pas détecté. Installe ou active l’extension, puis recharge cette page.");
      return;
    }
    setWalletConnecting(true);
    setWalletError("");
    try {
      // Request the wallet permission first so MetaMask can show its account
      // selector on the entry screen, including after a page refresh.
      await window.ethereum.request({
        method: "wallet_requestPermissions",
        params: [{ eth_accounts: {} }],
      });
      const accounts = await window.ethereum.request({ method: "eth_accounts" });
      let chainId = await window.ethereum.request({ method: "eth_chainId" });
      if (Number(BigInt(chainId)) !== 1337) {
        try {
          await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: "0x539" }],
          });
        } catch (error) {
          if (error.code === 4902) {
            throw new Error("Ajoute Civitas Besu local dans MetaMask (chain ID 1337), puis reconnecte.");
          }
          throw error;
        }
        chainId = await window.ethereum.request({ method: "eth_chainId" });
      }
      if (Number(BigInt(chainId)) !== 1337) throw new Error("Sélectionne Civitas Besu local dans MetaMask.");
      const selectedAccount = accounts[0] || "";
      if (!selectedAccount) throw new Error("Choisis un compte MetaMask autorisé pour Civitas.");
      setWalletAddress(selectedAccount);
      setAppEntered(true);
      setWalletError("");
    } catch (error) {
      setWalletError(error.message || "Connexion MetaMask refusée.");
    } finally {
      setWalletConnecting(false);
    }
  }

  function handleWalletButton() {
    if (!walletAddress) void connectWallet();
    else openWallet("event");
  }

  if (!walletReady) {
    return <div className="wallet-entry"><p>Vérification de MetaMask…</p></div>;
  }

  if (!appEntered || !walletAddress) {
    return (
      <main className="wallet-entry">
        <section className="wallet-entry-card">
          <span className="wallet-entry-mark">C</span>
          <p className="wallet-entry-kicker">CIVITAS · SMART CITY</p>
          <h1>Connexion à Civitas</h1>
          <p className="wallet-entry-copy">
            Connecte MetaMask au réseau Civitas Besu local pour accéder au tableau de bord et aux services urbains.
          </p>
          <div className="wallet-entry-network"><span>Réseau requis</span><strong>Civitas Besu local · chain ID 1337</strong></div>
          <button className="wallet-entry-connect" onClick={connectWallet} disabled={walletConnecting}>
            {walletConnecting ? "Connexion à MetaMask…" : "Connecter MetaMask et entrer"}
          </button>
          {walletError && <p className="wallet-entry-error" role="alert">{walletError}</p>}
        </section>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeSection={dashboard.section}
        domains={dashboard.networkDomains}
        isOpen={mobileMenuOpen}
        onNavigate={navigateTo}
        onSelectDomain={selectDomain}
        onNotice={dashboard.showNotice}
      />

      <main className="main">
        <TopBar
          section={dashboard.section}
          status={dashboard.status}
          civBalance={civBalance}
          walletConnecting={walletConnecting}
          onMenuClick={() => setMobileMenuOpen((isOpen) => !isOpen)}
          onAlert={() => openWallet("alert")}
          onWallet={handleWalletButton}
          walletAddress={walletAddress}
          onNotice={dashboard.showNotice}
        />

        <div className="page-content">
          {!SHOW_ENERGY_CASE_ONLY && dashboard.section !== "Toutes les activités" && (
            <PageHeading
              filterOpen={dashboard.filterOpen}
              onFilter={toggleFilter}
              onAlert={() => openWallet("alert")}
            />
          )}

          {dashboard.section === "Vue d’ensemble" && SHOW_ENERGY_CASE_ONLY && (
            <div className="energy-case-page">
              <section className="energy-case-intro">
                <span className="eyebrow">ÉTUDE DE CAS · DOMAINE ÉNERGIE</span>
                <h1>Surveillance des compteurs intelligents</h1>
                <p>Compare une mesure à son historique, repère une anomalie et suis la validation adaptative jusqu’à Besu.</p>
              </section>
              <EnergySensorControl
                sensorId="ENE-004"
                onAction={(message) => {
                  dashboard.refresh();
                  setSuccessMessage(message);
                }}
              />
              <ActivityPanel
                events={dashboard.events}
                alerts={dashboard.alerts}
                pendingEvents={dashboard.pendingEvents}
                onValidate={setApprovalEvent}
                filterOpen={dashboard.filterOpen}
                selectedDomain={dashboard.domain}
                onFilterToggle={() => dashboard.setFilterOpen((isOpen) => !isOpen)}
                onDomainSelect={dashboard.setDomain}
                onNotice={dashboard.showNotice}
                onViewAll={() => dashboard.setSection("Toutes les activités")}
              />
            </div>
          )}

          {dashboard.section === "Vue d’ensemble" && !SHOW_ENERGY_CASE_ONLY && (
            <>
              <StatsGrid metrics={dashboard.metrics} />
              <CitySection
                selectedAsset={dashboard.selectedAsset}
                onSelectAsset={dashboard.setSelectedAsset}
                alerts={dashboard.alerts}
                onAlert={() => openWallet("alert")}
                account={walletAddress}
                onSensorAction={(message) => {
                  dashboard.refresh();
                  setSuccessMessage(message);
                }}
                onOpenMap={() => navigateTo("Jumeau numérique")}
              />
              <div className="bottom-grid">
                <ActivityPanel
                  events={dashboard.events}
                  alerts={dashboard.alerts}
                  pendingEvents={dashboard.pendingEvents}
                  onValidate={setApprovalEvent}
                  filterOpen={dashboard.filterOpen}
                  selectedDomain={dashboard.domain}
                  onFilterToggle={() => dashboard.setFilterOpen((isOpen) => !isOpen)}
                  onDomainSelect={dashboard.setDomain}
                  onNotice={dashboard.showNotice}
                  onViewAll={() => dashboard.setSection("Toutes les activités")}
                />
                <NetworkPanel
                  domains={dashboard.networkDomains}
                  onSelectDomain={selectDomain}
                  onNotice={dashboard.showNotice}
                />
              </div>
            </>
          )}

          {!SHOW_ENERGY_CASE_ONLY && dashboard.section === "Jumeau numérique" && (
            <CitySection
              selectedAsset={dashboard.selectedAsset}
              onSelectAsset={dashboard.setSelectedAsset}
              alerts={dashboard.alerts}
              onAlert={() => openWallet("alert")}
              account={walletAddress}
              onSensorAction={(message) => {
                dashboard.refresh();
                setSuccessMessage(message);
              }}
              onOpenMap={() => navigateTo("Jumeau numérique")}
            />
          )}
          {dashboard.section === "Infrastructures" && <AssetRegistry />}
          {dashboard.section === "Toutes les activités" && (
            <AllActivities onValidate={setApprovalEvent} />
          )}
          {dashboard.section === "Réseaux & nœuds" && (
            <NetworkPanel
              domains={dashboard.networkDomains}
              onSelectDomain={selectDomain}
              onNotice={dashboard.showNotice}
            />
          )}
          {dashboard.section === "Gouvernance" && <GovernancePanel account={walletAddress} />}
          {dashboard.section === "Économie citoyenne" && <CitizenEconomy account={walletAddress} />}
          {dashboard.section === "Études de cas" && <DomainStudySimulator />}

          <footer className="footer">
            <span>
              © 2026 CIVITAS <i>·</i> Consensus applicatif · état Besu mesuré
            </span>
            <span>
              <i className="live-dot" /> {dashboard.status}
              <i className="footer-sep">·</i>
              <a href="http://localhost:8000/docs" target="_blank" rel="noreferrer">
                API <ExternalLink size={10} />
              </a>
              <i className="footer-sep">·</i>
              {dashboard.blockNumber === null
                ? "Bloc —"
                : `Bloc #${formatNumber(dashboard.blockNumber)}`}
            </span>
          </footer>
        </div>
      </main>

      <AppToast message={dashboard.notice} />
      {walletOpen && (
        <WalletWorkbench
          initialMode={walletMode}
          account={walletAddress}
          onClose={() => setWalletOpen(false)}
          onComplete={(message) => {
            dashboard.refresh();
            setSuccessMessage(message || "Action enregistrée dans Civitas");
          }}
        />
      )}
      {approvalEvent && (
        <PendingEventApprovalModal
          event={approvalEvent}
          account={walletAddress}
          onClose={() => setApprovalEvent(null)}
          onComplete={(message) => {
            dashboard.refresh();
            setSuccessMessage(message);
          }}
        />
      )}
      {successMessage && (
        <ActionSuccessModal message={successMessage} onClose={() => setSuccessMessage("")} />
      )}
    </div>
  );
}
