import { useEffect, useMemo, useState } from "react";
import { domainColors, domainLabels } from "../data/city.js";
import { domains } from "../data/dashboard.js";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

function normalizeEvent(event) {
  return {
    id: `api-${event.id}`,
    time: new Date(event.accepted_at).toLocaleTimeString("fr-FR"),
    timestamp: new Date(event.accepted_at).getTime(),
    domain: domainLabels[event.domain] || event.domain.toUpperCase(),
    title: event.title || `Événement ${event.domain}`,
    actor: event.actor_id,
    detail:
      event.detail || `${event.sensor_id || event.actor_id} · ${event.criticality}`,
    color:
      event.criticality === "critique" ? "red" : domainColors[event.domain] || "blue",
    hash: event.chain_tx_hash || event.hash || "",
    chainStatus: event.chain_status || "unknown",
  };
}

export function useUrbanDashboard() {
  const [section, setSection] = useState("Vue d’ensemble");
  const [domain, setDomain] = useState("Tous les domaines");
  const [selectedAsset, setSelectedAsset] = useState("");
  const [events, setEvents] = useState([]);
  const [pendingEvents, setPendingEvents] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [status, setStatus] = useState("Connexion en cours");
  const [blockNumber, setBlockNumber] = useState(null);
  const [metrics, setMetrics] = useState({ tps: 0, events: 0, reputation: 0, tokens: 0 });
  const [networkDomains, setNetworkDomains] = useState(
    domains.map((domain) => ({
      ...domain,
      validators: 0,
      latency: null,
      latency_ms: null,
      connected: false,
    })),
  );
  const [filterOpen, setFilterOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [refreshRevision, setRefreshRevision] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function refreshDashboard() {
      try {
        const [healthResponse, metricsResponse, eventsResponse, pendingResponse, alertsResponse, networksResponse] =
          await Promise.all([
            fetch(`${API}/health`),
            fetch(`${API}/api/metrics`),
            fetch(`${API}/api/events?limit=20`),
            fetch(`${API}/api/events/pending`),
            fetch(`${API}/api/alerts`),
            fetch(`${API}/api/networks`),
          ]);

        if (!healthResponse.ok || !isMounted) {
          return;
        }

        const health = await healthResponse.json();
        const connected = Boolean(health.blockchain?.connected);
        setStatus(connected ? "Besu QBFT connecté" : "API · données de démonstration");
        setBlockNumber(health.blockchain?.latest_block ?? null);

        if (metricsResponse.ok) {
          const nextMetrics = await metricsResponse.json();
          setMetrics((current) => ({ ...current, ...nextMetrics }));
        }

        if (eventsResponse.ok) {
          const response = await eventsResponse.json();
          const liveEvents = (response.items || []).map(normalizeEvent);
          setEvents((current) => {
            const localEvents = current.filter(
              (event) => !String(event.id).startsWith("api-"),
            );
            const mergedEvents = [...liveEvents, ...localEvents];
            const uniqueEvents = mergedEvents.filter(
              (event, index, allEvents) =>
                allEvents.findIndex((item) => item.id === event.id) === index,
            );
            return uniqueEvents.slice(0, 30);
          });
        }

        if (pendingResponse.ok) {
          const response = await pendingResponse.json();
          setPendingEvents(response.items || []);
        }

        if (alertsResponse.ok) {
          const response = await alertsResponse.json();
          setAlerts(response.items || []);
        }

        if (networksResponse.ok) {
          const response = await networksResponse.json();
          const colors = new Map(domains.map((item) => [item.id, item.color]));
          setNetworkDomains(
            response.map((item) => ({
              ...item,
              name: item.label,
              color: colors.get(item.id) || "blue",
              latency: item.latency_ms,
            })),
          );
        }
      } catch {
        if (isMounted) {
          setStatus("Mode démonstration");
        }
      }
    }

    refreshDashboard();
    const intervalId = setInterval(refreshDashboard, 10_000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [refreshRevision]);

  const visibleEvents = useMemo(() => {
    if (domain === "Tous les domaines") {
      return events;
    }

    return events.filter((event) =>
      event.domain.toLowerCase().startsWith(domain.toLowerCase()),
    );
  }, [domain, events]);

  function showNotice(message) {
    setNotice(message);
    setTimeout(() => setNotice(""), 2700);
  }

  function refresh() {
    setRefreshRevision((revision) => revision + 1);
  }

  return {
    alerts,
    blockNumber,
    domain,
    domains,
    events: visibleEvents,
    filterOpen,
    metrics,
    networkDomains,
    notice,
    pendingEvents,
    section,
    selectedAsset,
    setDomain,
    setFilterOpen,
    setSection,
    setSelectedAsset,
    refresh,
    showNotice,
    status,
  };
}
