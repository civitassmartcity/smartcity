const $ = (selector) => document.querySelector(selector);
const status = $("#status");

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail || `Erreur API ${response.status}`);
  return body;
}

async function connectWallet() {
  if (!window.ethereum) throw new Error("Installe MetaMask puis recharge Civitas.");
  const [account] = await window.ethereum.request({ method: "eth_requestAccounts" });
  const chain = await window.ethereum.request({ method: "eth_chainId" });
  status.textContent = `Portefeuille ${account} · chain ${Number.parseInt(chain, 16)}`;
  return account;
}

async function loadHealth() {
  try {
    const health = await api("/health");
    status.textContent = `API ${health.api} · Besu ${health.blockchain.connected ? "en ligne" : "hors ligne"}`;
  } catch {
    status.textContent = "API Civitas indisponible";
  }
}

$("#connect").addEventListener("click", () => connectWallet().catch((error) => {
  status.textContent = error.message;
}));

$("#event-form").addEventListener("submit", async (submitEvent) => {
  submitEvent.preventDefault();
  const output = $("#event-status");
  const button = $("#submit-event");
  button.disabled = true;
  output.textContent = "Préparation de la signature…";
  try {
    const account = await connectWallet();
    if (await window.ethereum.request({ method: "eth_chainId" }) !== "0x539") {
      throw new Error("Sélectionne Civitas Besu local (chain ID 1337) dans MetaMask.");
    }
    const actorId = $("#actor-id").value.trim();
    const nonceResult = await api(`/api/actors/${encodeURIComponent(actorId)}/next-nonce`);
    const event = {
      actor_id: actorId,
      actor_type: $("#actor-type").value,
      domain: $("#domain").value,
      asset_id: $("#asset-id").value.trim(),
      criticality: $("#criticality").value,
      payload: JSON.parse($("#payload").value),
      observed_at: new Date().toISOString(),
      nonce: Number(nonceResult.nonce),
      actor_address: account,
      signature: `0x${"00".repeat(65)}`,
      approvals: [],
    };
    const preview = await api("/api/consensus/preview", {
      method: "POST", body: JSON.stringify(event),
    });
    event.signature = await window.ethereum.request({
      method: "personal_sign", params: [preview.decision_hash, account],
    });
    const result = await api("/api/events/submit", {
      method: "POST", body: JSON.stringify(event),
    });
    output.textContent = result.status === "accepted"
      ? "Événement accepté et enregistré."
      : `Événement en attente · ${result.approval_count}/${result.approval_threshold} validations`;
  } catch (error) {
    output.textContent = error.message || "Échec de soumission.";
  } finally {
    button.disabled = false;
  }
});

loadHealth();
