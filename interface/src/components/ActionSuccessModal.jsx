import { Check, X } from "lucide-react";
import "../styles/action-success.css";

export default function ActionSuccessModal({ message, onClose }) {
  return (
    <div className="action-success-backdrop" role="presentation">
      <section className="action-success-dialog" role="dialog" aria-modal="true" aria-labelledby="action-success-title">
        <button className="action-success-close" onClick={onClose} aria-label="Fermer">
          <X size={18} />
        </button>
        <span className="action-success-icon"><Check size={25} /></span>
        <p className="action-success-kicker">CIVITAS · CONFIRMATION</p>
        <h2 id="action-success-title">Action enregistrée</h2>
        <p className="action-success-message">{message}</p>
        <button className="action-success-button" onClick={onClose}>Continuer</button>
      </section>
    </div>
  );
}
