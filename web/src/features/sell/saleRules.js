// The app's preview of a sale, so the front desk sees the total before saving.
// The server (web/functions/counter, priceSale) checks it all again and has the last word.
const live = (passes) => passes.filter((p) => p.status !== "archived" && p.status !== "voided");
/** True when the member never had a pass: the admission fee applies and intro offers are open. */
export function isFirstPass(memberPasses) {
    return live(memberPasses).length === 0;
}
/** The pass types this member may buy: intro offers only for a first pass (FR-PAS-03). */
export function sellable(passTypes, memberPasses) {
    const first = isFirstPass(memberPasses);
    return passTypes.filter((p) => p.isActive !== false && (!p.isIntroOffer || first));
}
/** Pass price plus the admission fee on a first pass, unless it is waived (FR-PAS-02). */
export function saleTotal(pass, memberPasses, waived) {
    const admission = isFirstPass(memberPasses) && pass.admissionFee > 0 && !waived ? pass.admissionFee : 0;
    return { total: pass.price + admission, admission };
}
export const taka = (n) => `৳${(n ?? 0).toLocaleString("en-IN")}`;
