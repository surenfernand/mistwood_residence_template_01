/**
 * Guest refund amount after optional retention of PayHere processing fees.
 * Policy values come from site_settings (Admin → Settings → Booking).
 * @see https://support.payhere.lk/api-&-mobile-sdk/refund-api (partial refund via `amount`)
 */

export function roundMoneyLKR(amount) {
  return Math.round(Number(amount) * 100) / 100;
}

/** @param {{ payhereRefundFeePercent?: number | null, payhereRefundRetainProcessingFee?: boolean | null } | null | undefined} row */
export function refundPolicyFromSettings(row) {
  const raw = row?.payhereRefundFeePercent ?? row?.payhere_refund_fee_percent;
  const n = Number(raw);
  const processingFeePercent = Number.isFinite(n) && n >= 0 && n <= 100 ? n : 3.5;
  const retain = row?.payhereRefundRetainProcessingFee ?? row?.payhere_refund_retain_processing_fee;
  const retainProcessingFee = retain !== false;
  return { processingFeePercent, retainProcessingFee };
}

export async function loadRefundPolicy(db) {
  const { rows } = await db.query(
    `select payhere_refund_fee_percent as "payhereRefundFeePercent",
            payhere_refund_retain_processing_fee as "payhereRefundRetainProcessingFee"
       from site_settings where id = 1`,
  );
  return refundPolicyFromSettings(rows[0]);
}

/**
 * @param {number} depositPaid Amount the guest paid through PayHere (verified deposit).
 * @param {{ processingFeePercent?: number, retainProcessingFee?: boolean }} [policy]
 */
export function computePayhereGuestRefund(depositPaid, policy = {}) {
  const paidAmount = roundMoneyLKR(depositPaid);
  if (!(paidAmount > 0)) {
    throw Object.assign(new Error("Deposit amount must be greater than zero."), { status: 400 });
  }

  const processingFeePercent = Number.isFinite(Number(policy.processingFeePercent))
    ? Number(policy.processingFeePercent)
    : 3.5;
  const retainProcessingFee = policy.retainProcessingFee !== false;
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