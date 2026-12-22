import test from "node:test";
import assert from "node:assert/strict";
import { onlinePaymentsEnabled } from "./online-payments.js";

test("online payments stay off unless ONLINE_PAYMENTS_ENABLED=true", () => {
  const previous = process.env.ONLINE_PAYMENTS_ENABLED;
  try {
    delete process.env.ONLINE_PAYMENTS_ENABLED;
    assert.equal(onlinePaymentsEnabled(), false);
    process.env.ONLINE_PAYMENTS_ENABLED = "false";
    assert.equal(onlinePaymentsEnabled(), false);
    process.env.ONLINE_PAYMENTS_ENABLED = "true";
    assert.equal(onlinePaymentsEnabled(), true);
  } finally {
    if (previous == null) delete process.env.ONLINE_PAYMENTS_ENABLED;
    else process.env.ONLINE_PAYMENTS_ENABLED = previous;
  }
});
