import { useEffect, useRef, useState } from "react";
import { Download, X } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";
const EMPTY_SIGNATURE = `0x${"00".repeat(65)}`;

async function post(path, body) {
  const response = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json();
  if (!response.ok) {
    const error = new Error(payload.detail || `Erreur HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return payload;
}

function saveJson(name, data) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function readJsonFiles(files) {
  return Promise.all(
    Array.from(files).map(async (file) => JSON.parse(await file.text())),
  );
}

async function walletRequest(ethereum, method, params) {
  try {
    return await ethereum.request(params ? { method, params } : { method });
  } catch (error) {
    const detail = new Error(error.message || `MetaMask refused ${method}.`);
    detail.code = error.code;
    detail.walletMethod = method;
    throw detail;
  }
}

async function nextNonce(actorId) {
  const response = await fetch(
    `${API}/api/actors/${encodeURIComponent(actorId)}/next-nonce`,
  );
  const result = await response.json();
  if (response.ok) return result.next_nonce;
  return null;
}

export default function WalletWorkbench({
  account,
  onClose,
  onComplete,
  initialMode = "event",
}) {
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState(initialMode);
  const [signedRequest, setSignedRequest] = useState(null);
  const [requestToSign, setRequestToSign] = useState(null);
  const [validatorNotice, setValidatorNotice] = useState("");
  const [actorId, setActorId] = useState("operator-metamask-001");
  const [actorType, setActorType] = useState("operator");
  const [domain, setDomain] = useState("mobilite");
  const [assetId, setAssetId] = useState("MOB-008");
  const [nonce, setNonce] = useState("4");
  const [criticality, setCriticality] = useState("routine");
  const [payloadText, setPayloadText] = useState('{"vehicles_per_hour":650}');
  const [zone, setZone] = useState("District Central");
  const [severity, setSeverity] = useState("critical");
  const [message, setMessage] = useState("Alerte urbaine signée");
  const approvalFiles = useRef(null);

  useEffect(() => {
    const demoActors = {
      "0x7c53b2931233a5de84a1a2f9707ae0434947c70c": ["citizen-rbt-demo-001", "citizen"],
      "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266": ["operator-metamask-001", "operator"],
      "0xdb7bd5b9efe2396fc63385759826edbe8e1d72a4": ["sensor-rbt-demo-001", "sensor"],
    };
    const demoActor = demoActors[account?.toLowerCase()];
    if (demoActor) {
      setActorId(demoActor[0]);
      setActorType(demoActor[1]);
    }
  }, [account]);

  useEffect(() => {
    let active = true;
    nextNonce(actorId).then((next) => {
      if (active && next !== null) setNonce(String(next));
    });
    return () => { active = false; };
  }, [actorId]);

  async function activeAccount() {
    if (!window.ethereum || !account)
      throw new Error("Connecte MetaMask depuis l’en-tête de Civitas avant de signer.");
    const [accounts, chainId] = await Promise.all([
      walletRequest(window.ethereum, "eth_accounts"),
      walletRequest(window.ethereum, "eth_chainId"),
    ]);
    if (Number(BigInt(chainId)) !== 1337)
      throw new Error("Sélectionne Civitas Besu local dans MetaMask.");
    if (!accounts.some((item) => item.toLowerCase() === account.toLowerCase()))
      throw new Error("Le compte connecté a changé. Reconnecte-le depuis l’en-tête.");
    return account;
  }

  async function signDigest(address, digest) {
    const bytes = `0x${digest.replace(/^0x/, "")}`;
    return walletRequest(window.ethereum, "personal_sign", [bytes, address]);
  }

  async function createOrSubmit() {
    let signingAddress = "";
    setBusy(true);
    setNotice(
      signedRequest
        ? "Vérification des signatures puis envoi à l’API…"
        : "Ouverture de MetaMask pour signer…",
    );
    try {
      if (signedRequest) {
        const envelopes = await readJsonFiles(approvalFiles.current?.files || []);
        const approvalsByAddress = new Map(
          envelopes.map((item) => [item.signer.toLowerCase(), item.signature]),
        );
        const candidates = new Map(
          signedRequest.required_signers.map((validator) => [
            validator.toLowerCase(),
            validator,
          ]),
        );
        const approvals = [...approvalsByAddress.entries()]
          .filter(([address]) => candidates.has(address))
          .map(([address, signature]) => ({
            validator: candidates.get(address),
            signature,
          }));
        const threshold =
          signedRequest.approval_threshold ?? signedRequest.required_signers.length;
        const event = { ...signedRequest.event, approvals };
        if (event.approvals.length < threshold) {
          saveJson("civitas-validator-request.json", signedRequest);
          throw new Error(
            "Il manque des signatures. Le fichier de demande a été téléchargé pour les validateurs.",
          );
        }
        const path = signedRequest.kind === "alert" ? "/api/alerts" : "/api/events";
        const body =
          signedRequest.kind === "alert"
            ? {
                zone: event.asset_id,
                severity: event.payload.severity,
                message: event.payload.message,
                source_actor: event.actor_id,
                actor_type: event.actor_type,
                actor_address: event.actor_address,
                observed_at: event.observed_at,
                nonce: event.nonce,
                signature: event.signature,
                approvals: event.approvals,
              }
            : event;
        const accepted = await post(path, body);
        setNonce(String(Number(event.nonce) + 1));
        setSignedRequest(null);
        setNotice(`Accepté · ${accepted.chain_status || "enregistré"}`);
        onComplete?.(mode === "alert" ? "Alerte ajoutée dans Civitas" : "Événement ajouté dans Civitas");
        onClose();
        return;
      }

      const address = await activeAccount();
      signingAddress = address;
      let event;
      if (mode === "alert") {
        event = {
          domain: "securite",
          actor_id: actorId,
          actor_type: actorType,
          asset_id: zone,
          payload: { severity, message },
          observed_at: new Date().toISOString(),
          nonce: Number(nonce),
          actor_address: address,
          signature: EMPTY_SIGNATURE,
          approvals: [],
          criticality:
            severity === "low"
              ? "routine"
              : severity === "medium"
                ? "sensible"
                : "critique",
        };
      } else {
        let payload;
        try {
          payload = JSON.parse(payloadText);
        } catch {
          throw new Error("Le JSON de la charge est invalide.");
        }
        event = {
          domain,
          actor_id: actorId,
          actor_type: actorType,
          asset_id: assetId,
          payload,
          observed_at: new Date().toISOString(),
          nonce: Number(nonce),
          actor_address: address,
          signature: EMPTY_SIGNATURE,
          approvals: [],
          criticality,
        };
      }
      const preview = await post("/api/consensus/preview", event);
      event.signature = await signDigest(address, preview.decision_hash);
      const request = { api: API, kind: mode, event, ...preview };
      if (mode === "alert") {
        const pending = await post("/api/alerts/submit", {
          zone: event.asset_id,
          severity,
          message,
          source_actor: actorId,
          actor_type: actorType,
          actor_address: event.actor_address,
          observed_at: event.observed_at,
          nonce: event.nonce,
          signature: event.signature,
          approvals: [],
        });
        if (pending.status === "accepted") {
          onComplete?.("Alerte ajoutée dans Civitas");
        } else {
          onComplete?.(`Alerte ajoutée · en attente de validations (${pending.approval_count}/${pending.approval_threshold})`);
        }
        onClose();
        return;
      }
      if (preview.required_signers.length) {
        const pending = await post("/api/events/submit", event);
        onComplete?.(`Événement ajouté · en attente de validations (${pending.approval_count}/${pending.approval_threshold})`);
        onClose();
        return;
      }
      const path = mode === "alert" ? "/api/alerts" : "/api/events";
      const body =
        mode === "alert"
          ? {
              zone: event.asset_id,
              severity,
              message,
              source_actor: actorId,
              actor_type: actorType,
              actor_address: event.actor_address,
              observed_at: event.observed_at,
              nonce: event.nonce,
              signature: event.signature,
              approvals: [],
            }
          : event;
      const accepted = await post(path, body);
      setNonce(String(Number(event.nonce) + 1));
      setNotice(`Accepté · ${accepted.chain_status || "enregistré"}`);
      onComplete?.(mode === "alert" ? "Alerte ajoutée dans Civitas" : "Événement ajouté dans Civitas");
      onClose();
    } catch (error) {
      if (error.code === 4100) {
        setNotice(`MetaMask a refusé « ${error.walletMethod || "la demande"} » (4100). Ouvre MetaMask, autorise le compte pour Civitas sur Besu, puis réessaie.`);
      } else if (error.code === 4001) {
        setNotice("La demande MetaMask a été refusée. Relance l’action et approuve la connexion ou la signature.");
      } else if (error.status === 403 && signingAddress) {
        setNotice(
          `Acteur non reconnu : le compte ${signingAddress} n’est pas inscrit avec l’identifiant « ${actorId} » et le rôle « ${actorType} ». Vérifie l’adresse MetaMask, l’identifiant et le rôle.`,
        );
      } else {
        setNotice(error.message || "La demande a échoué.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function signValidatorRequest() {
    if (!requestToSign) {
      const error = "Charge d’abord le fichier JSON de demande reçu du demandeur.";
      setValidatorNotice(error);
      setNotice(error);
      return;
    }
    setBusy(true);
    const progress = "Demande chargée. Vérification du compte validateur dans MetaMask…";
    setValidatorNotice(progress);
    setNotice(progress);
    try {
      const address = await activeAccount();
      if (
        !requestToSign.required_signers.some(
          (item) => item.toLowerCase() === address.toLowerCase(),
        )
      ) {
        throw new Error("Ce portefeuille ne fait pas partie des validateurs demandés.");
      }
      const signature = await signDigest(address, requestToSign.decision_hash);
      saveJson("civitas-validator-signature.json", { signer: address, signature });
      const success = "Signature validateur téléchargée. Transmets ce JSON au demandeur.";
      setValidatorNotice(success);
      setNotice(success);
    } catch (error) {
      const detail = error.message || "Signature impossible.";
      setValidatorNotice(detail);
      setNotice(detail);
    } finally {
      setBusy(false);
    }
  }

  async function loadRequest(file) {
    if (!file) return;
    try {
      const request = JSON.parse(await file.text());
      if (!request.event || !request.decision_hash || !Array.isArray(request.required_signers)) {
        throw new Error("Ce fichier ne contient pas une demande Civitas valide.");
      }
      setRequestToSign(request);
      setSignedRequest(request);
      const success = "Demande chargée. Vérifie les adresses requises avant de signer.";
      setValidatorNotice(success);
      setNotice(success);
    } catch {
      const error = "Le fichier JSON de demande est invalide.";
      setValidatorNotice(error);
      setNotice(error);
    }
  }

  async function refreshNonce() {
    try {
      const next = await nextNonce(actorId);
      if (next === null) setNotice("Impossible de lire le nonce de cet acteur.");
      else {
        setNonce(String(next));
        setNotice(`Prochain nonce : ${next}.`);
      }
    } catch {
      setNotice("Impossible de lire le nonce de cet acteur.");
    }
  }

  return (
    <div
      className="wallet-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="wallet-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wallet-title"
      >
        <header className="wallet-dialog-head">
          <div>
            <small>CIVITAS · SIGNATURE EIP-191</small>
            <h2 id="wallet-title">Portefeuille et validations</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Fermer">
            <X size={18} />
          </button>
        </header>
        <div className="wallet-connect-row">
          <span>{account ? `${account.slice(0, 8)}…${account.slice(-6)}` : "Portefeuille non connecté"}</span>
          <small>Connexion gérée depuis l’en-tête</small>
        </div>
        {notice && (
          <p
            className="wallet-notice wallet-connect-notice"
            role="status"
            aria-live="polite"
          >
            {notice}
          </p>
        )}
        <p className="wallet-help">
          {mode === "validator"
            ? "Choisis un portefeuille dont l’adresse figure dans la demande JSON. Réseau Besu local, chain ID 1337."
            : "MetaMask doit utiliser le réseau Besu local (chain ID 1337). L’acteur connecté doit être inscrit dans CityActorRegistry."}
        </p>

        <div className="wallet-tabs">
          <button
            className={mode === "event" ? "active" : ""}
            onClick={() => {
              setMode("event");
              if (signedRequest?.kind !== "event") setSignedRequest(null);
              setRequestToSign(null);
              setNotice("");
            }}
          >
            Événement
          </button>
          <button
            className={mode === "alert" ? "active" : ""}
            onClick={() => {
              setMode("alert");
              if (signedRequest?.kind !== "alert") setSignedRequest(null);
              setRequestToSign(null);
              setNotice("");
            }}
          >
            Alerte
          </button>
        </div>

        {mode !== "validator" && <div className="wallet-form-grid">
          <label>
            Identifiant acteur
            <input
              value={actorId}
              onChange={(e) => setActorId(e.target.value)}
              onBlur={refreshNonce}
            />
          </label>
          <label>
            Rôle
            <select value={actorType} onChange={(e) => setActorType(e.target.value)}>
              <option value="sensor">Capteur</option>
              <option value="operator">Opérateur</option>
              <option value="citizen">Citoyen</option>
            </select>
          </label>
          <label>
            Nonce suivant
            <input
              type="number"
              min="0"
              value={nonce}
              onChange={(e) => setNonce(e.target.value)}
            />
          </label>
          {mode === "event" ? (
            <>
              <label>
                Domaine
                <select value={domain} onChange={(e) => setDomain(e.target.value)}>
                  <option value="mobilite">Mobilité</option>
                  <option value="energie">Énergie</option>
                  <option value="environnement">Environnement</option>
                  <option value="securite">Sécurité</option>
                </select>
              </label>
              <label>
                Actif
                <input value={assetId} onChange={(e) => setAssetId(e.target.value)} />
              </label>
              <label>
                Criticité
                <select
                  value={criticality}
                  onChange={(e) => setCriticality(e.target.value)}
                >
                  <option value="routine">Courante</option>
                  <option value="sensible">Sensible</option>
                  <option value="critique">Critique</option>
                </select>
              </label>
              <label className="wide">
                Charge JSON
                <textarea
                  value={payloadText}
                  onChange={(e) => setPayloadText(e.target.value)}
                  rows="3"
                />
              </label>
            </>
          ) : (
            <>
              <label>
                Zone
                <input value={zone} onChange={(e) => setZone(e.target.value)} />
              </label>
              <label>
                Gravité
                <select value={severity} onChange={(e) => setSeverity(e.target.value)}>
                  <option value="low">Basse</option>
                  <option value="medium">Moyenne</option>
                  <option value="high">Haute</option>
                  <option value="critical">Critique</option>
                </select>
              </label>
              <label className="wide">
                Message
                <input value={message} onChange={(e) => setMessage(e.target.value)} />
              </label>
            </>
          )}
        </div>}

        {mode !== "validator" && signedRequest && (
          <div className="approval-box">
            <strong>
              Quorum requis : {signedRequest.approval_threshold} signature(s) de validateur
            </strong>
            <span>
              Comptes éligibles ({signedRequest.required_signers.length}) : {signedRequest.required_signers.join(" · ")}
            </span>
            <small>
              {signedRequest.approval_threshold < signedRequest.required_signers.length
                ? `Soumets ${signedRequest.approval_threshold} signatures distinctes parmi ces ${signedRequest.required_signers.length} comptes. Les autres peuvent remplacer un validateur indisponible.`
                : `Chaque compte indiqué doit signer (${signedRequest.approval_threshold} signature(s)).`}
            </small>
            <label>
              Fichiers de signature reçus
              <input
                ref={approvalFiles}
                type="file"
                accept="application/json,.json"
                multiple
              />
            </label>
            <button className="form-action" disabled={busy} onClick={createOrSubmit}>
              Soumettre avec les approbations
            </button>
          </div>
        )}

        {mode === "validator" && <div className="validator-box">
          <label>
            Demande JSON reçue de l’opérateur
            <input
              type="file"
              accept="application/json,.json"
              onChange={(e) => loadRequest(e.target.files?.[0])}
            />
          </label>
          <button
            type="button"
            className="form-action secondary"
            disabled={busy}
            onClick={signValidatorRequest}
          >
            {busy ? "En attente de MetaMask…" : "Signer la demande validateur"}
          </button>
          {validatorNotice && (
            <p className="wallet-notice validator-notice" role="status" aria-live="polite">
              {validatorNotice}
            </p>
          )}
        </div>}

        {mode === "validator" && signedRequest && (
          <div className="approval-box">
            <strong>Soumettre avec les signatures reçues</strong>
            <span>
              Charge {signedRequest.approval_threshold} fichiers de validateurs distincts.
            </span>
            <label>
              Fichiers de signature reçus
              <input
                ref={approvalFiles}
                type="file"
                accept="application/json,.json"
                multiple
              />
            </label>
            <button className="form-action" disabled={busy} onClick={createOrSubmit}>
              Soumettre avec les approbations
            </button>
          </div>
        )}

        {mode !== "validator" && !signedRequest && (
          <>
            <button
              type="button"
              className="form-action submit"
              disabled={busy}
              onClick={createOrSubmit}
            >
              {busy
                ? "Signature en cours…"
                : mode === "alert"
                  ? "Signer et déclencher l’alerte"
                  : "Signer et soumettre l’événement"}
            </button>
            {notice && (
              <p className="wallet-notice wallet-action-notice" role="status" aria-live="polite">
                {notice}
              </p>
            )}
          </>
        )}
        <div className="wallet-foot">
          <Download size={13} /> Les validations des événements sont enregistrées dans Civitas ; la clé reste dans MetaMask.
        </div>
      </section>
    </div>
  );
}
