/** Online PayHere checkout is opt-in so booking requests can run without payment. */
export function onlinePaymentsEnabled() {
  return String(process.env.ONLINE_PAYMENTS_ENABLED || "").trim().toLowerCase() === "true";
}
