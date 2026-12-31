import { useCallback, useEffect, useState } from "react";
import { BrowserProvider, Contract } from "ethers";
import "../styles/governance.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";
const GOVERNANCE_ABI = [
  "function voterWeight(address) view returns (uint32)",
  "function createProposal(bytes32 decisionHash, uint64 durationSeconds)",
  "function vote(uint256 id, bool support)",
  "function finalize(uint256 id)",
];

async function ensureBesuNetwork() {
  const ethereum = window.ethereum;
  if (!ethereum) throw new Error("MetaMask n?est pas disponible.");
  const chainId = "0x539";
  const current = await ethereum.request({ method: "eth_chainId" });
  if (Number(BigInt(current)) === 1337) return;
  await ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId }] });
}

export default function GovernancePanel({ account }) {
  const [governance, setGovernance] = useState(null);
  const [weight, setWeight] = useState(0);
  const [hash, setHash] = useState("");
  const [duration, setDuration] = useState("3600");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const response = await fetch(`${API}/api/governance`);
    const body = await response.json();
    if (!response.ok) throw new Error(body.detail || "Lecture de la gouvernance impossible.");
    setGovernance(body);
  }, []);

  useEffect(() => {
    let active = true;
    refresh().catch((error) => active && setNotice(error.message));
    const timer = window.setInterval(() => refresh().catch(() => {}), 10_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [refresh]);

  useEffect(() => {
    let active = true;
    setWeight(0);
    if (!account || !governance?.contract_address || !window.ethereum) return () => { active = false; };
    async function loadWeight() {
      try {
        const provider = new BrowserProvider(window.ethereum);
        const contract = new Contract(governance.contract_address, GOVERNANCE_ABI, provider);
        const nextWeight = Number(await contract.voterWeight(account));
        if (active) setWeight(nextWeight);
      } catch (error) {
        if (active) setNotice(error.shortMessage || error.message || "Lecture du poids de vote impossible.");
      }
    }
    void loadWeight();
    return () => { active = false; };
  }, [account, governance?.contract_address]);

  async function getContract() {
    if (!account || !window.ethereum) throw new Error("Connecte MetaMask depuis l?accueil.");
    await ensureBesuNetwork();
    const provider = new BrowserProvider(window.ethereum);
    const signer = await provider.getSigner(account);
    return new Contract(governance.contract_address, GOVERNANCE_ABI, signer);
  }

  async function submitTransaction(label, action) {
    setBusy(true);
    setNotice(`${label} en attente de signature dans MetaMask?`);
    try {
      const contract = await getContract();
      const tx = await action(contract);
      setNotice(`Transaction ${tx.hash} en attente sur Besu?`);
      await tx.wait();
      setNotice(`${label} confirm? sur Besu.`);
      await refresh();
    } catch (error) {
      setNotice(error.shortMessage || error.reason || error.message || "Transaction refus?e.");
    } finally {
      setBusy(false);
    }
  }

  async function createProposal(event) {
    event.preventDefault();
    if (!/^0x[0-9a-fA-F]{64}$/.test(hash)) {
      setNotice("Le hash doit contenir 32 octets au format 0x suivi de 64 caract?res hexad?cimaux.");
      return;
    }
    await submitTransaction("Cr?ation de la proposition", (contract) => contract.createProposal(hash, BigInt(duration)));
  }

  async function vote(id, support) {
    await submitTransaction("Vote", async (contract) => {
      if (Number(await contract.voterWeight(account)) === 0) throw new Error("Ce compte n?a pas de poids de vote configur?.");
      return contract.vote(id, support);
    });
  }

  async function finalize(id) {
    await submitTransaction("Finalisation", (contract) => contract.finalize(id));
  }

  return (
    <section className="data-page panel">
      <header className="panel-heading">
        <div>
          <h2>Gouvernance locale</h2>
          <p>Propositions et votes enregistr?s dans UrbanGovernance.</p>
        </div>
        {governance && <strong>Quorum {governance.quorum_weight}</strong>}
      </header>
      <div className="governance-wallet">
        <span>{account ? `${account.slice(0, 8)}?${account.slice(-6)} ? poids ${weight}` : "Portefeuille non connect?"}</span>
      </div>
      {notice && <p className="wallet-notice" role="status" aria-live="polite">{notice}</p>}

      <form className="proposal-form" onSubmit={createProposal}>
        <label>
          Hash de d?cision ? mettre au vote
          <input value={hash} onChange={(event) => setHash(event.target.value)} placeholder="0x + 64 caract?res hexad?cimaux" />
        </label>
        <label>
          Dur?e (secondes)
          <input type="number" min="60" value={duration} onChange={(event) => setDuration(event.target.value)} />
        </label>
        <button className="form-action" disabled={busy || !governance || !account} type="submit">Cr?er la proposition</button>
      </form>

      {governance?.proposals.length === 0 && <p className="data-empty">Aucune proposition on-chain pour le moment.</p>}
      <div className="records-list">
        {governance?.proposals.map((proposal) => (
          <article className="record-row governance-record" key={proposal.id}>
            <div>
              <strong>Proposition #{proposal.id}</strong>
              <code>{proposal.decision_hash}</code>
              <span>Pour {proposal.yes_weight} ? Contre {proposal.no_weight} ? Quorum {proposal.quorum_weight}</span>
            </div>
            <strong>{proposal.finalized ? (proposal.approved ? "Adopt?e" : "Rejet?e") : "Vote ouvert"}</strong>
            <div className="governance-actions">
              {!proposal.finalized && <>
                <button type="button" className="form-action" disabled={busy || weight === 0} onClick={() => vote(proposal.id, true)}>Pour</button>
                <button type="button" className="form-action secondary" disabled={busy || weight === 0} onClick={() => vote(proposal.id, false)}>Contre</button>
                <button type="button" className="form-action secondary" disabled={busy} onClick={() => finalize(proposal.id)}>Finaliser</button>
              </>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
