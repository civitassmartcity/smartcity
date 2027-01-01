import { Activity, Building2, Coins, FlaskConical, Layers3, Radio, Shield } from "lucide-react";

// Display metadata only. Counts and latency are loaded from the live API.
export const domains = [
  { id: "mobilite", name: "Mobilité", ticker: "MOB", color: "blue" },
  { id: "energie", name: "Énergie", ticker: "ENE", color: "amber" },
  { id: "securite", name: "Sécurité", ticker: "SEC", color: "purple" },
  { id: "environnement", name: "Environnement", ticker: "ENV", color: "green" },
  { label: "Études de cas", icon: FlaskConical },
];

export const navigationItems = [
  { label: "Vue d’ensemble", icon: Activity },
  { label: "Jumeau numérique", icon: Layers3 },
  { label: "Infrastructures", icon: Building2 },
  { label: "Réseaux & nœuds", icon: Radio },
  { label: "Gouvernance", icon: Shield },
  { label: "Économie citoyenne", icon: Coins },
];

export function formatNumber(value) {
  return Number(value || 0).toLocaleString("fr-FR");
}
