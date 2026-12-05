/**
 * Guest refund amount after optional retention of PayHere processing fees.
 * @see https://www.payhere.lk/fees/
 * @see https://support.payhere.lk/api-&-mobile-sdk/refund-api (partial refund via `amount`)
 */

export function roundMoneyLKR(amount) {
  return Math.round(Number(amount) * 100) / 100;
}

/** Refund retention % (fixed on server — not exposed in admin UI). Override with PAYHERE_PROCESSING_FEE_PERCENT. */
export function payhereProcessingFeePercent() {
  const raw = process.env.PAYHERE_PROCESSING_FEE_PERCENT;
  if (raw != null && String(raw).trim() !== "") {
    const n = Number(raw);
    if (Number.isFinite(n) && n >= 0 && n <= 100) return n;
  }
  return 3.5;
}

export function payhereRefundRetainProcessingFee() {
  const raw = process.env.PAYHERE_REFUND_RETAIN_PROCESSING_FEE;
  if (raw == null || String(raw).trim() === "") return true;
  const v = String(raw).trim().toLowerCase();
  return v !== "false" && v !== "0" && v !== "no";
}

/**
 * @param {number} depositPaid Amount the guest paid through PayHere (verified deposit).
 * @returns {{
 *   paidAmount: number,
 *   processingFeePercent: number,
 *   retainProcessingFee: boolean,
 *   retainedFee: number,
 *   refundAmount: number,
 * }}
 */
export function computePayhereGuestRefund(depositPaid) {
  const paidAmount = roundMoneyLKR(depositPaid);
  if (!(paidAmount > 0)) {
    throw Object.assign(new Error("Deposit amount must be greater than zero."), { status: 400 });
  }

  const processingFeePercent = payhereProcessingFeePercent();
  const retainProcessingFee = payhereRefundRetainProcessingFee();
  let retainedFee = 0;
  if (retainProcessingFee && processingFeePercent > 0) {
    retainedFee = roundMoneyLKR((paidAmount * processingFeePercent) / 100);
    if (retainedFee >= paidAmount) {
      retainedFee = roundMoneyLKR(Math.max(0, paidAmount - 0.01));
    }
  }

  let refundAmount = roundMoneyLKR(paidAmount - retainedFee);
  if (refundAmount <= 0) {
    throw Object.assign(new Error("Configured fee retention leaves nothing to refund."), { status: 500 });
  }
  if (!retainProcessingFee || processingFeePercent === 0) {
    refundAmount = paidAmount;
    retainedFee = 0;
  }

  return {
    paidAmount,
    processingFeePercent,
    retainProcessingFee,
    retainedFee,
    refundAmount,
  };
}