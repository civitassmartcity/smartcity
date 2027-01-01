import { useState } from "react";
import { Check, X } from "lucide-react";
import "../styles/pending-approval.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function PendingEventApprovalModal({ event, account, onClose, onComplete }) {
  const [count, setCount] = useState(event.approval_count);
  const [approved, setApproved] = useState(event.approved_validators || []);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const eligible = event.required_signers || [];
  const isEligible = account && eligible.some((item) => item.toLowerCase() === account.toLowerCase());
  const alreadyApproved = account && approved.some((item) => item.toLowerCase() === account.toLowerCase());

  async function signAndSubmit() {
    if (!account || !isEligible || alreadyApproved || !window.ethereum) return;
    setBusy(true);
    setNotice("Vérification du compte connecté et de Besu…");
    try {
      const [activeAccount, chainId] = await Promise.all([
        window.ethereum.request({ method: "eth_accounts" }).then((accounts) => accounts[0]),
        window.ethereum.request({ method: "eth_chainId" }),
      ]);
      if (!activeAccount || activeAccount.toLowerCase() !== account.toLowerCase()) {
        throw new Error("Le compte actif a changé. Reconnecte-le depuis l’en-tête.");
      }
      if (Number(BigInt(chainId)) !== 1337) {
        throw new Error("Sélectionne Civitas Besu local dans MetaMask.");
      }

      setNotice("Confirme la signature du validateur dans MetaMask…");
      let signature = await window.ethereum.request({
        method: "personal_sign",
        params: [event.decision_hash, account],
      });
      if (!signature.startsWith("0x")) signature = `0x${signature}`;
      const response = await fetch(`${API}/api/events/pending/${encodeURIComponent(event.id)}/approvals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ validator: account, signature }),
      });
      const responseText = await response.text();
      let result = {};
      try { result = responseText ? JSON.parse(responseText) : {}; } catch { result = { detail: responseText }; }
      if (!response.ok) throw new Error(result.detail || `Erreur HTTP ${response.status}`);

      setCount(result.approval_count);
      setApproved(result.approved_validators || [...approved, account]);
      if (result.status === "accepted") {
        const successMessage = event.kind === "alert"
          ? `Alerte ajoutée dans Civitas · ${result.approval_count}/${result.approval_threshold} signatures`
          : `Événement ajouté dans Civitas · ${result.approval_count}/${result.approval_threshold} signatures`;
        onComplete?.(successMessage);
        onClose?.();
      } else {
        setNotice(`Signature enregistrée · ${result.approval_count}/${result.approval_threshold}`);
        onComplete?.(`Signature validée · ${result.approval_count}/${result.approval_threshold}`);
      }
    } catch (error) {
      setNotice(error.message || "La signature n’a pas été enregistrée.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wallet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="wallet-dialog pending-approval-dialog" role="dialog" aria-modal="true">
        <header className="wallet-dialog-head">
          <div>
            <small>VALIDATION MULTI-ACTEURS · EIP-191</small>
            <h2>Valider l’événement</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Fermer"><X size={18} /></button>
        </header>

        <div className="pending-event-summary">
          <strong>{event.event.actor_id} · {event.event.asset_id}</strong>
          <span>{event.event.domain} · {event.event.criticality} · {event.consensus}</span>
          <code>{JSON.stringify(event.event.payload)}</code>
        </div>

        <div className="pending-quorum">
          <strong>{count}/{event.approval_threshold}</strong>
          <span>signatures enregistrées</span>
        </div>

        <div className="pending-signers">
          <strong>Validateurs pouvant signer</strong>
          {eligible.map((validator) => {
            const hasSigned = approved.some((item) => item.toLowerCase() === validator.toLowerCase());
            const isCurrent = account?.toLowerCase() === validator.toLowerCase();
            return (
              <div className={`pending-signer ${hasSigned ? "signed" : ""} ${isCurrent ? "current" : ""}`} key={validator}>
                <span>{hasSigned ? <Check size={14} /> : "·"}</span>
                <code>{validator}</code>
                {isCurrent && <small>compte connecté</small>}
                {hasSigned && <small>signé</small>}
              </div>
            );
          })}
        </div>

        {!account && <p className="wallet-notice">Connecte MetaMask depuis l’en-tête avant d’ouvrir cette fenêtre.</p>}
        {account && !isEligible && <p className="wallet-notice">Le compte connecté n’est pas dans la liste. Change de compte depuis MetaMask ; la fenêtre se mettra à jour.</p>}
        {alreadyApproved && <p className="wallet-notice">Ce compte a déjà signé cet événement.</p>}
        {notice && <p className="wallet-notice" role="status" aria-live="polite">{notice}</p>}

        <button className="form-action submit" disabled={busy || !isEligible || alreadyApproved || count >= event.approval_threshold} onClick={signAndSubmit}>
          {busy ? "Signature en cours…" : "Signer et enregistrer la validation"}
        </button>
      </section>
    </div>
  );
}
