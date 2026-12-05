import assert from "node:assert/strict";
import test from "node:test";
import { validateCancelAndRefundEligibility, idempotencyKeyForRequest } from "./booking-cancel-refund.js";
import { payhereRefundConfigured } from "./payhere-refund.js";
import { computePayhereGuestRefund } from "./payhere-refund-breakdown.js";

test("validateCancelAndRefundEligibility rejects non-website bookings", () => {
  const message = validateCancelAndRefundEligibility({
    requestStatus: "confirmed",
    bookingStatus: "confirmed",
    source: "phone",
    payment: { id: 1 },
    acceptedRefund: null,
  });
  assert.equal(message, "Cancel and refund is only available for website bookings.");
});

test("validateCancelAndRefundEligibility rejects when not confirmed", () => {
  const message = validateCancelAndRefundEligibility({
    requestStatus: "checked_in",
    bookingStatus: "checked_in",
    source: "website",
    payment: { id: 1 },
    acceptedRefund: null,
  });
  assert.match(message, /confirmed/);
});

test("validateCancelAndRefundEligibility rejects missing PayHere deposit", () => {
  const message = validateCancelAndRefundEligibility({
    requestStatus: "confirmed",
    bookingStatus: "confirmed",
    source: "website",
    payment: null,
    acceptedRefund: null,
  });
  assert.equal(message, "No verified PayHere deposit was found for this booking.");
});

test("validateCancelAndRefundEligibility rejects duplicate refunds", () => {
  const message = validateCancelAndRefundEligibility({
    requestStatus: "confirmed",
    bookingStatus: "confirmed",
    source: "website",
    payment: { id: 1 },
    acceptedRefund: { id: 9 },
  });
  assert.equal(message, "A refund has already been recorded for this payment.");
});

test("validateCancelAndRefundEligibility accepts eligible paid website booking", () => {
  const message = validateCancelAndRefundEligibility({
    requestStatus: "confirmed",
    bookingStatus: "confirmed",
    source: "website",
    payment: { id: 1 },
    acceptedRefund: null,
  });
  assert.equal(message, null);
});

test("idempotency key is stable per booking request", () => {
  assert.equal(idempotencyKeyForRequest(12), "br-12-cancel-refund");
});

test("computePayhereGuestRefund retains processing fee by default", () => {
  const priorPercent = process.env.PAYHERE_PROCESSING_FEE_PERCENT;
  const priorRetain = process.env.PAYHERE_REFUND_RETAIN_PROCESSING_FEE;
  process.env.PAYHERE_PROCESSING_FEE_PERCENT = "3.30";
  process.env.PAYHERE_REFUND_RETAIN_PROCESSING_FEE = "true";
  const result = computePayhereGuestRefund(10000);
  assert.equal(result.paidAmount, 10000);
  assert.equal(result.retainedFee, 330);
  assert.equal(result.refundAmount, 9670);
  process.env.PAYHERE_PROCESSING_FEE_PERCENT = priorPercent;
  process.env.PAYHERE_REFUND_RETAIN_PROCESSING_FEE = priorRetain;
});

test("computePayhereGuestRefund can refund full deposit when retention disabled", () => {
  const priorRetain = process.env.PAYHERE_REFUND_RETAIN_PROCESSING_FEE;
  process.env.PAYHERE_REFUND_RETAIN_PROCESSING_FEE = "false";
  const result = computePayhereGuestRefund(5000);
  assert.equal(result.refundAmount, 5000);
  assert.equal(result.retainedFee, 0);
  process.env.PAYHERE_REFUND_RETAIN_PROCESSING_FEE = priorRetain;
});

test("payhereRefundConfigured follows env presence", () => {
  const priorId = process.env.PAYHERE_APP_ID;
  const priorSecret = process.env.PAYHERE_APP_SECRET;
  delete process.env.PAYHERE_APP_ID;
  delete process.env.PAYHERE_APP_SECRET;
  assert.equal(payhereRefundConfigured(), false);
  process.env.PAYHERE_APP_ID = priorId;
  process.env.PAYHERE_APP_SECRET = priorSecret;
});