const status = document.querySelector("#status");
fetch("/health").then((r) => r.json())
  .then((health) => { status.textContent = `API ${health.api} ? Besu ${health.blockchain.connected ? "en ligne" : "hors ligne"}`; })
  .catch(() => { status.textContent = "API Civitas indisponible"; });
document.querySelector("#connect").addEventListener("click", async () => {
  if (!window.ethereum) return alert("MetaMask requis");
  const [account] = await window.ethereum.request({ method: "eth_requestAccounts" });
  status.textContent = `Portefeuille connect? : ${account}`;
});
