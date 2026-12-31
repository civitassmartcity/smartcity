import { Activity, Blocks, Coins, Shield } from "lucide-react";
import { formatNumber } from "../data/dashboard.js";

function StatCard({ label, color, icon: Icon, value, footer, children }) {
  return (
    <article className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className={`stat-icon ${color}`}>
          <Icon size={16} />
        </span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-foot">
        <span>{footer}</span>
        {children}
      </div>
    </article>
  );
}

function Ring({ value }) {
  const score = Math.max(0, Math.min(100, Number(value) || 0));
  const circumference = 2 * Math.PI * 11;
  return (
    <span className="mini-ring" aria-label={`Réputation moyenne ${score} sur 100`}>
      <svg viewBox="0 0 30 30" aria-hidden="true">
        <circle cx="15" cy="15" r="11" />
        <circle
          cx="15"
          cy="15"
          r="11"
          className="ring-progress"
          style={{ strokeDasharray: circumference, strokeDashoffset: circumference * (1 - score / 100) }}
        />
      </svg>
      <span>{score.toLocaleString("fr-FR", { maximumFractionDigits: 0 })}</span>
    </span>
  );
}

export default function StatsGrid({ metrics }) {
  const tps = Number(metrics.tps || 0).toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const reputation = Number(metrics.reputation || 0);
  const civSupply = metrics.token_connected
    ? Number(metrics.tokens || 0).toLocaleString("fr-FR", { maximumFractionDigits: 2 })
    : "—";

  return (
    <section className="stat-grid" aria-label="Indicateurs réels de la ville">
      <StatCard
        label="DÉBIT MOYEN · 60 S"
        color="blue"
        icon={Activity}
        value={<>{tps} <small>év./s</small></>}
        footer={`${formatNumber(metrics.events_last_minute)} événement(s) sur la dernière minute`}
      />

      <StatCard
        label="ÉVÉNEMENTS ACCEPTÉS"
        color="green"
        icon={Blocks}
        value={formatNumber(metrics.events)}
        footer="Événements enregistrés par Civitas"
      />

      <StatCard
        label="RÉPUTATION ACTEURS"
        color="amber"
        icon={Shield}
        value={<>{reputation.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}<small> / 100</small></>}
        footer={`${formatNumber(metrics.reputation_actors)} acteur(s) avec historique accepté`}
      >
        <Ring value={reputation} />
      </StatCard>

      <StatCard
        label="CIV EN CIRCULATION"
        color="purple"
        icon={Coins}
        value={<>{civSupply}<small> CIV</small></>}
        footer={`${formatNumber(metrics.citizen_events)} contribution(s) · ${formatNumber(metrics.reward_requests)} CIV attribués`}
      />
    </section>
  );
}
