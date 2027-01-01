import { Activity, Check, ChevronRight, SlidersHorizontal } from "lucide-react";

const filterOptions = ["Tous les domaines", "Mobilité", "Énergie", "Sécurité", "Environnement"];

export default function ActivityPanel({
  events,
  alerts = [],
  pendingEvents = [],
  onValidate,
  filterOpen,
  selectedDomain,
  onFilterToggle,
  onDomainSelect,
  onNotice,
  onViewAll,
}) {
  const activities = [
    ...events.map((event) => ({ ...event, kind: "event", timestamp: event.timestamp || 0 })),
    ...alerts.map((alert) => ({
      ...alert,
      kind: "alert",
      timestamp: new Date(alert.created_at || 0).getTime(),
    })),
  ]
    .sort((first, second) => second.timestamp - first.timestamp)
    .slice(0, 8);

  const recentPending = [...pendingEvents].sort(
    (first, second) => new Date(second.created_at || 0) - new Date(first.created_at || 0),
  );

  return (
    <section className="panel events-panel">
      <div className="panel-heading">
        <div>
          <h2>Activité du réseau</h2>
          <p>Événements et alertes acceptés ou en attente de validation.</p>
        </div>
        <button className="more-btn" aria-label="Afficher les filtres" onClick={onFilterToggle}>
          <SlidersHorizontal size={16} />
        </button>
      </div>

      {filterOpen && (
        <div className="filter-chips">
          {filterOptions.map((option) => (
            <button
              className={selectedDomain === option ? "chosen" : ""}
              key={option}
              onClick={() => onDomainSelect(option)}
            >
              {option}
            </button>
          ))}
        </div>
      )}

      <div className="events-list">
        {pendingEvents.length > 0 && (
          <div className="pending-events-section">
            <div className="pending-events-title">En attente de validation</div>
            {recentPending.map((pending) => (
              <article className="pending-event-row" key={pending.id}>
                <span className="pending-event-copy">
                  <strong>
                    {pending.kind === "alert" ? "Alerte" : pending.event.actor_id} · {pending.event.asset_id}
                  </strong>
                  <small>
                    {pending.kind === "alert" ? `${pending.event.payload.severity} · ${pending.event.payload.message}` : pending.event.domain}
                    {` · ${pending.consensus}`}
                  </small>
                </span>
                <span className="approval-progress">
                  {pending.approval_count}/{pending.approval_threshold}
                </span>
                <button className="pending-validate-btn" onClick={() => onValidate?.(pending)}>
                  Valider
                </button>
              </article>
            ))}
          </div>
        )}
        {events.length === 0 && alerts.length === 0 && pendingEvents.length === 0 && (
          <p className="empty-events">Aucun événement enregistré pour le moment.</p>
        )}
        {activities.map((activity) => (
          activity.kind === "alert" ? (
            <article className="event-row" key={`alert-${activity.id}`}>
              <span className="event-symbol red"><Activity size={15} /></span>
              <span className="event-info">
                <span className="event-title">
                  Alerte {activity.severity || "urbaine"}
                  <span className="domain-badge red">Sécurité</span>
                </span>
                <span className="event-detail">{activity.zone} · {activity.message}</span>
              </span>
              <span className="event-hash">
                <span><Check size={11} /> Acceptée</span>
                <code>{activity.id}</code>
              </span>
              <time>{new Date(activity.timestamp).toLocaleTimeString("fr-FR")}</time>
            </article>
          ) : (
            <article className="event-row" key={activity.id}>
              <span className={`event-symbol ${activity.color}`}><Activity size={15} /></span>
              <span className="event-info">
                <span className="event-title">
                  {activity.title}<span className={`domain-badge ${activity.color}`}>{activity.domain}</span>
                </span>
                <span className="event-detail">{activity.detail}</span>
              </span>
              <span className="event-hash">
                <span><Check size={11} /> Accepté</span>
                <code>{activity.hash}</code>
              </span>
              <time>{activity.time}</time>
            </article>
          )
        ))}
      </div>

      <button className="panel-footer" onClick={onViewAll || (() => onNotice("Historique des activités"))}>
        Explorer toutes les transactions <ChevronRight size={14} />
      </button>
    </section>
  );
}
