import { useEffect, useMemo, useState } from "react";
import { Activity, Check, ChevronLeft, ChevronRight, Clock3, RefreshCw } from "lucide-react";
import "../styles/all-activities.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";
const FILTERS = ["Tout", "En attente", "Ancrés"];

function makeRows(events, pending) {
  const accepted = events.map((event) => ({
    id: "event-" + event.id,
    timestamp: Date.parse(event.accepted_at) || 0,
    actor: event.actor_id,
    title: event.title || "Événement " + event.domain,
    detail: event.detail || event.domain + " · " + event.asset_id,
    status: event.chain_status || "pending",
    pending: false,
    hash: event.chain_tx_hash || "",
  }));
  const waiting = pending.map((item) => ({
    id: "pending-" + item.id,
    timestamp: Date.parse(item.created_at) || 0,
    actor: item.event.actor_id,
    title: "Événement " + item.event.domain,
    detail: item.event.asset_id + " · " + JSON.stringify(item.event.payload),
    status: item.approval_count + "/" + item.approval_threshold + " signatures",
    pending: true,
    hash: "",
  }));
  return [...accepted, ...waiting].sort((a, b) => b.timestamp - a.timestamp);
}

export default function AllActivities({ initialDomain = "" }) {
  const [events, setEvents] = useState([]);
  const [pending, setPending] = useState([]);
  const [filter, setFilter] = useState(initialDomain || "Tout");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function refresh() {
    setLoading(true);
    try {
      const [eventResponse, pendingResponse] = await Promise.all([
        fetch(API + "/api/events?limit=200"),
        fetch(API + "/api/events/pending"),
      ]);
      const [eventBody, pendingBody] = await Promise.all([
        eventResponse.json(),
        pendingResponse.json(),
      ]);
      if (!eventResponse.ok) throw new Error(eventBody.detail || "Lecture des événements impossible.");
      if (!pendingResponse.ok) throw new Error(pendingBody.detail || "Lecture des validations en attente impossible.");
      setEvents(eventBody.items || []);
      setPending(pendingBody.items || []);
      setError("");
    } catch (reason) {
      setError(reason.message || "API Civitas inaccessible.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 10_000);
    return () => window.clearInterval(timer);
  }, []);

  const rows = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr-FR");
    return makeRows(events, pending).filter((row) => {
      if (filter === "En attente" && !row.pending) return false;
      if (filter === "Ancrés" && (row.pending || row.status !== "confirmed")) return false;
      if (filter && !FILTERS.includes(filter)) {
        const needle = filter.toLocaleLowerCase("fr-FR");
        if (!(row.title + " " + row.detail).toLocaleLowerCase("fr-FR").includes(needle)) return false;
      }
      return !query || (row.actor + " " + row.title + " " + row.detail + " " + row.status).toLocaleLowerCase("fr-FR").includes(query);
    });
  }, [events, pending, filter, search]);
  const pageSize = 20;
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <section className="all-activities-page">
      <header className="all-activities-heading">
        <div><span className="all-activities-kicker">HISTORIQUE CIVITAS</span><h1>Activité du réseau</h1><p>Événements acceptés et validations applicatives en attente.</p></div>
        <button className="all-activities-refresh" disabled={loading} onClick={() => void refresh()}><RefreshCw size={14} className={loading ? "all-activities-spinning" : ""} /> Actualiser</button>
      </header>
      <div className="all-activities-toolbar">
        <div className="all-activities-filters">
          {FILTERS.map((item) => <button key={item} className={filter === item ? "active" : ""} onClick={() => { setFilter(item); setPage(1); }}>{item}</button>)}
        </div>
        <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Rechercher un acteur, actif ou événement" />
        <span className="all-activities-count">{rows.length} résultat(s)</span>
      </div>
      {error && <p className="all-activities-error" role="status">{error}</p>}
      <div className="all-activities-table-wrap">
        <table className="all-activities-table">
          <thead><tr><th>Événement / actif</th><th>Acteur</th><th>État</th><th>Horodatage</th></tr></thead>
          <tbody>
            {visibleRows.length === 0 ? <tr><td className="all-activities-empty" colSpan={4}>Aucun événement pour ce filtre.</td></tr> : visibleRows.map((row) => (
              <tr key={row.id}>
                <td><span className="all-activities-type"><Activity size={13} />{row.title}</span><small>{row.detail}</small></td>
                <td><code>{row.actor}</code></td>
                <td>{row.pending ? <span className="all-activities-pending">{row.status}</span> : <span className="all-activities-accepted"><Check size={12} />{row.status}{row.hash ? " · " + row.hash.slice(0, 12) + "…" : ""}</span>}</td>
                <td><Clock3 size={12} /> {row.timestamp ? new Date(row.timestamp).toLocaleString("fr-FR") : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav className="all-activities-pagination" aria-label="Pagination">
        <button disabled={currentPage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft size={14} /> Précédent</button>
        <span>Page {currentPage} / {pageCount}</span>
        <button disabled={currentPage >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>Suivant <ChevronRight size={14} /></button>
      </nav>
    </section>
  );
}
