import { useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, Check, ChevronLeft, ChevronRight, Clock3, RefreshCw } from "lucide-react";
import "../styles/all-activities.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

function makeActivityRows(events, alerts, pending) {
  return [
    ...events.map((event) => ({
      id: `event-${event.id}`,
      kind: "Événement",
      timestamp: Date.parse(event.accepted_at) || 0,
      actor: event.actor_id,
      title: event.title || `Événement ${event.domain}`,
      detail: event.detail || event.domain,
      status: event.chain_status || "Accepté",
      hash: event.chain_tx_hash || "",
      raw: event,
    })),
    ...alerts.map((alert) => ({
      id: `alert-${alert.id}`,
      kind: "Alerte",
      timestamp: Date.parse(alert.created_at) || 0,
      actor: alert.source_actor,
      title: `Alerte ${alert.severity || "urbaine"}`,
      detail: `${alert.zone} · ${alert.message}`,
      status: alert.chain_status || "Acceptée",
      hash: alert.chain_tx_hash || "",
      raw: alert,
    })),
    ...pending.map((item) => ({
      id: `pending-${item.id}`,
      kind: item.kind === "alert" ? "Alerte en attente" : "Événement en attente",
      timestamp: Date.parse(item.created_at) || 0,
      actor: item.event.actor_id,
      title: item.kind === "alert" ? `Alerte ${item.event.payload.severity}` : `Événement ${item.event.domain}`,
      detail: `${item.event.asset_id} · ${JSON.stringify(item.event.payload)}`,
      status: `${item.approval_count}/${item.approval_threshold} signatures`,
      hash: "",
      raw: item,
    })),
  ].sort((first, second) => second.timestamp - first.timestamp);
}

export default function AllActivities({ onValidate }) {
  const [events, setEvents] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [pending, setPending] = useState([]);
  const [filter, setFilter] = useState("Tout");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function refresh() {
    setLoading(true);
    try {
      const responses = await Promise.all([
        fetch(`${API}/api/events?limit=200`),
        fetch(`${API}/api/alerts`),
        fetch(`${API}/api/events/pending`),
      ]);
      const bodies = await Promise.all(responses.map((response) => response.json()));
      const failed = responses.findIndex((response) => !response.ok);
      if (failed >= 0) throw new Error(bodies[failed].detail || "Impossible de charger l’historique.");
      setEvents(bodies[0].items || []);
      setAlerts(bodies[1].items || []);
      setPending(bodies[2].items || []);
      setError("");
    } catch (requestError) {
      setError(requestError.message || "Impossible de charger l’historique.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 10_000);
    return () => window.clearInterval(timer);
  }, []);

  const activities = useMemo(() => {
    const rows = makeActivityRows(events, alerts, pending);
    const normalizedSearch = search.trim().toLocaleLowerCase("fr-FR");
    return rows.filter((row) => {
      const matchesKind = filter === "Tout"
        || (filter === "Événements" && row.kind.startsWith("Événement"))
        || (filter === "Alertes" && row.kind.startsWith("Alerte"));
      const searchable = `${row.actor} ${row.title} ${row.detail} ${row.status}`.toLocaleLowerCase("fr-FR");
      return matchesKind && (!normalizedSearch || searchable.includes(normalizedSearch));
    });
  }, [events, alerts, pending, filter, search]);
  const pageSize = 20;
  const pageCount = Math.max(1, Math.ceil(activities.length / pageSize));
  const visiblePage = Math.min(page, pageCount);
  const pageActivities = activities.slice((visiblePage - 1) * pageSize, visiblePage * pageSize);

  return (
    <section className="all-activities-page">
      <header className="all-activities-heading">
        <div>
          <span className="all-activities-kicker">CIVITAS · HISTORIQUE</span>
          <h1>Toutes les activités</h1>
          <p>Événements, alertes et demandes de validation triés du plus récent au plus ancien.</p>
        </div>
        <button className="all-activities-refresh" onClick={refresh} disabled={loading}>
          <RefreshCw size={15} className={loading ? "all-activities-spinning" : ""} />
          Actualiser
        </button>
      </header>

      <div className="all-activities-toolbar">
        <div className="all-activities-filters">
          {["Tout", "Événements", "Alertes"].map((option) => (
            <button className={filter === option ? "active" : ""} key={option} onClick={() => { setFilter(option); setPage(1); }}>
              {option}
            </button>
          ))}
        </div>
        <input
          value={search}
          onChange={(event) => { setSearch(event.target.value); setPage(1); }}
          placeholder="Rechercher un acteur, un actif ou un message"
          aria-label="Rechercher dans les activités"
        />
      </div>

      {error && <p className="all-activities-error" role="alert">{error}</p>}
      <div className="all-activities-count">
        {activities.length} activité(s) · page {visiblePage}/{pageCount}
      </div>
      <div className="all-activities-table-wrap">
        <table className="all-activities-table">
          <thead><tr><th>Type et détail</th><th>Acteur</th><th>Date et heure</th><th>État</th><th>Transaction Besu</th><th>Action</th></tr></thead>
          <tbody>
            {pageActivities.map((row) => {
              const isPending = row.id.startsWith("pending-");
              return (
                <tr key={row.id}>
                  <td>
                    <span className="all-activities-type">
                      {row.kind.startsWith("Alerte") ? <AlertTriangle size={14} /> : <Activity size={14} />}
                      {row.kind}
                    </span>
                    <small>{row.title} · {row.detail}</small>
                  </td>
                  <td><code>{row.actor}</code></td>
                  <td><Clock3 size={12} /> {row.timestamp ? new Date(row.timestamp).toLocaleString("fr-FR") : "—"}</td>
                  <td><span className={isPending ? "all-activities-pending" : "all-activities-accepted"}>{isPending ? row.status : <><Check size={12} /> {row.status}</>}</span></td>
                  <td><code>{row.hash || "—"}</code></td>
                  <td>{isPending ? <button className="all-activities-validate" onClick={() => onValidate?.(row.raw)}>Valider</button> : "—"}</td>
                </tr>
              );
            })}
            {!activities.length && !error && <tr><td colSpan="6" className="all-activities-empty">Aucune activité ne correspond à la recherche.</td></tr>}
          </tbody>
        </table>
      </div>
      {pageCount > 1 && (
        <nav className="all-activities-pagination" aria-label="Pagination des activités">
          <button onClick={() => setPage(visiblePage - 1)} disabled={visiblePage <= 1}>
            <ChevronLeft size={14} /> Précédent
          </button>
          <span>Page {visiblePage} sur {pageCount}</span>
          <button onClick={() => setPage(visiblePage + 1)} disabled={visiblePage >= pageCount}>
            Suivant <ChevronRight size={14} />
          </button>
        </nav>
      )}
    </section>
  );
}
