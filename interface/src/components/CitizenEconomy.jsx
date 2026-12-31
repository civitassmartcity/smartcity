import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function CitizenEconomy({ account }) {
  const [economy, setEconomy] = useState(null);
  const [balance, setBalance] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`${API}/api/economy`)
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.detail || "Lecture du token impossible.");
        return body;
      })
      .then((body) => active && setEconomy(body))
      .catch((reason) => active && setError(reason.message));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!account) {
      setBalance(null);
      return () => { active = false; };
    }
    fetch(`${API}/api/economy/balance?address=${encodeURIComponent(account)}`)
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.detail || "Lecture du solde impossible.");
        return body;
      })
      .then((body) => active && setBalance(body.balance))
      .catch(() => active && setBalance(null));
    return () => { active = false; };
  }, [account]);

  return (
    <section className="data-page panel">
      <header className="panel-heading">
        <div>
          <h2>Économie citoyenne</h2>
          <p>Offre du token de contribution lue depuis CivitasToken.</p>
        </div>
        {economy && <strong>{economy.symbol} · ERC-20</strong>}
      </header>
      {error && <p className="data-error">{error}</p>}
      {economy && (
        <div className="economy-stats">
          <div><span>Solde du compte connecté</span><strong>{account ? `${Number(balance || 0).toLocaleString("fr-FR")} ${economy.symbol}` : "Connecte MetaMask"}</strong></div>
          <div><span>Émis sur Besu</span><strong>{economy.total_supply.toLocaleString("fr-FR")} {economy.symbol}</strong></div>
          <div><span>Plafond du contrat</span><strong>{economy.max_supply.toLocaleString("fr-FR")} {economy.symbol}</strong></div>
        </div>
      )}
      <p className="data-empty">Une contribution citoyenne ne reçoit des CIV que si sa signature est valide et son score de qualité atteint le seuil configuré.</p>
    </section>
  );
}
