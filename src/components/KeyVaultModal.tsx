"use client";

import { useState } from "react";
import { KeyRound, Shield, Trash2, X } from "lucide-react";

interface KeyVaultModalProps {
  open: boolean;
  serverKeyAvailable: boolean;
  currentByokKey: string;
  onSaveKey: (key: string) => void;
  onClearKey: () => void;
  onClose: () => void;
}

export function KeyVaultModal({
  open,
  serverKeyAvailable,
  currentByokKey,
  onSaveKey,
  onClearKey,
  onClose,
}: KeyVaultModalProps) {
  const [draft, setDraft] = useState(currentByokKey);
  const [error, setError] = useState("");

  if (!open) return null;

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!/^[\x21-\x7E]{12,256}$/.test(cleaned)) {
      setError("Enter a valid Sarvam API subscription key (12+ non-space characters).");
      return;
    }
    setError("");
    onSaveKey(cleaned);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="key-vault-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14110F]/65 p-4 backdrop-blur-[2px]"
    >
      <div className="docket-card w-full max-w-lg bg-white p-6">
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#14110F] pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#FF4D00]" aria-hidden="true" />
            <h2 id="key-vault-title" className="font-display text-xl font-extrabold">
              Sarvam BYOK Key Vault
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Key Vault"
            className="border-2 border-[#14110F] p-1 hover:bg-[#FFF0E8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-start gap-2.5 border-2 border-[#14110F] bg-[#ECFDF3] p-3 text-xs text-[#14110F]">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#127A4B]" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-bold text-[#127A4B]">Zero-Leak Security Architecture</p>
            <p className="leading-relaxed text-[#14110F]/90">
              Your key stays only inside browser <code className="font-mono-tabular font-bold">sessionStorage</code>{" "}
              (wiped when you close the tab) and is forwarded strictly via{" "}
              <code className="font-mono-tabular font-bold">x-sarvam-api-key</code>. Server{" "}
              <code className="font-mono-tabular font-bold">.env</code> keys are blocked on public deployments.
            </p>
          </div>
        </div>

        {serverKeyAvailable && !currentByokKey && (
          <p className="mt-3 border border-[#14110F] bg-[#FFF0E8] px-3 py-2 text-xs font-semibold text-[#14110F]">
            Local loopback detected: this machine already has a local `.env` Sarvam key configured for offline-free BYOK use. You may leave this blank locally or paste another key to override.
          </p>
        )}

        <form onSubmit={handleSave} className="mt-4 space-y-3">
          <div>
            <label
              htmlFor="sarvam-key-input"
              className="block text-xs font-bold uppercase tracking-wider text-[#5A534C]"
            >
              Sarvam API Subscription Key
            </label>
            <input
              id="sarvam-key-input"
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="sk_..."
              className="mt-1.5 w-full border-2 border-[#14110F] bg-[#FBF8F3] px-3 py-2.5 font-mono-tabular text-sm text-[#14110F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D00]"
            />
            {error && <p className="mt-1.5 text-xs font-bold text-[#D92D20]">{error}</p>}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {currentByokKey ? (
              <button
                type="button"
                onClick={() => {
                  setDraft("");
                  onClearKey();
                  onClose();
                }}
                className="docket-btn flex items-center gap-1.5 bg-[#FEF2F2] px-3 py-2 text-xs font-bold text-[#D92D20]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Session Key</span>
              </button>
            ) : (
              <span className="text-[11px] font-semibold text-[#5A534C]">
                Or close to continue exploring 0-credit demos
              </span>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="docket-btn bg-white px-4 py-2 text-xs font-bold text-[#14110F]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="docket-btn bg-[#FF4D00] px-4 py-2 text-xs font-bold text-white"
              >
                Save to Session Vault
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
