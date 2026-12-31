import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function AssetRegistry() {
  const [assets, setAssets] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`${API}/api/assets`)
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.detail || "Lecture des actifs impossible.");
        return body;
      })
      .then((body) => active && setAssets(body))
      .catch((reason) => active && setError(reason.message));
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="data-page panel">
      <header className="panel-heading">
        <div>
          <h2>Actifs urbains ERC-721</h2>
          <p>Propriétaires et empreintes du jumeau numérique lus depuis Besu.</p>
        </div>
        <strong>{assets.length} actifs on-chain</strong>
      </header>
      {error && <p className="data-error">{error}</p>}
      {!error && assets.length === 0 && <p className="data-empty">Aucun NFT urbain trouvé.</p>}
      <div className="data-card-grid">
        {assets.map((asset) => (
          <article className="data-card" key={asset.token_id}>
            <div className="data-card-title">
              <strong>{asset.name}</strong>
              <span>#{asset.token_id}</span>
            </div>
            <span>{asset.asset_id} · {asset.category}</span>
            <small>Propriétaire {asset.owner}</small>
            <code title={asset.twin_state_hash}>Jumeau · {asset.twin_state_hash.slice(0, 14)}…</code>
          </article>
        ))}
      </div>
    </section>
  );
}
