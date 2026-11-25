import { useT } from "../../lib/i18n/LocalizationProvider";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { isWallet, METHODS } from "./methodRules";

/** Cash / bKash / Nagad / Rocket / Card / Bank, and the TrxID (wallets) or reference (card, bank). */
export function MethodPicker({ method, trxId, onMethod, onTrx }: { method: string; trxId: string; onMethod: (m: string) => void; onTrx: (v: string) => void }) {
  const { t } = useT();
  return (
    <div className="method-picker full">
      <span className="method-label">{t("sell.method")}</span>
      <div className="segmented method-options" role="radiogroup" aria-label={t("sell.method")}>
        {METHODS.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={method === m} className={method === m ? "on" : ""} onClick={() => onMethod(m)}>
            {t(`method.${m}` as TranslationKey)}
          </button>
        ))}
      </div>
      {method !== "cash" ? (
        <label className="form-field method-trx">
          <span>{isWallet(method) ? t("method.trxId", { method: t(`method.${method}` as TranslationKey) }) : t("method.reference")}</span>
          <input value={trxId} required={isWallet(method)} autoCapitalize="characters" spellCheck={false} onChange={(e) => onTrx(e.target.value)} placeholder={isWallet(method) ? "8N7A2KD91F" : ""} />
        </label>
      ) : null}
    </div>
  );
}
