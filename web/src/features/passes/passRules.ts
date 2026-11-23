// Pure rules for pass types; no Blocks calls, so tests can import them.
import { passProblem } from "../setup/setupProgress";

export type PassForm = {
  name: string; kind: "time" | "visits"; durationDays: number; visits: number; price: number; admissionFee: number;
  coversClasses: boolean; isIntroOffer: boolean; allowFreeze: boolean; maxFreezeDays: number; freezeFee: number;
};

export const MAX_FREEZE_DAYS = 90;

/** The reason a pass can't be saved, as a translation key, or undefined when it can. */
export function passFormProblem(pass: PassForm): string | undefined {
  const basic = passProblem(pass);
  if (basic) return basic;
  if (pass.allowFreeze) {
    if (!Number.isInteger(pass.maxFreezeDays) || pass.maxFreezeDays < 1 || pass.maxFreezeDays > MAX_FREEZE_DAYS) return "passes.error.freezeDays";
    if (!Number.isInteger(pass.freezeFee) || pass.freezeFee < 0) return "passes.error.freezeFee";
  }
  return undefined;
}

/** What the form saves: visits only for a visits pass, freeze values only when freezing is allowed. */
export function passRow(pass: PassForm) {
  return {
    ...pass,
    name: pass.name.trim(),
    visits: pass.kind === "visits" ? pass.visits : 0,
    maxFreezeDays: pass.allowFreeze ? pass.maxFreezeDays : 0,
    freezeFee: pass.allowFreeze ? pass.freezeFee : 0
  };
}

/** Starting values for a new pass in this kind of studio. */
export function blankPass(businessType: string | undefined): PassForm {
  const classes = businessType === "studio";
  return {
    name: "", kind: classes ? "visits" : "time", durationDays: 30, visits: classes ? 10 : 0, price: 0, admissionFee: 0,
    coversClasses: classes, isIntroOffer: false, allowFreeze: !classes, maxFreezeDays: classes ? 0 : 15, freezeFee: 0
  };
}
