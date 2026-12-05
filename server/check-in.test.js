import assert from "node:assert/strict";
import test from "node:test";
import { checkInTransition, describeCheckInState } from "./check-in.js";

test("describeCheckInState allows confirm from confirmed", () => {
  const state = describeCheckInState("confirmed");
  assert.equal(state.canCheckIn, true);
  assert.equal(state.alreadyCheckedIn, false);
});

test("describeCheckInState treats checked_in as already complete", () => {
  const state = describeCheckInState("checked_in");
  assert.equal(state.canCheckIn, false);
  assert.equal(state.alreadyCheckedIn, true);
});

test("checkInTransition is idempotent when already checked in", () => {
  const result = checkInTransition("checked_in");
  assert.equal(result.ok, true);
  assert.equal(result.alreadyCheckedIn, true);
});

test("checkInTransition rejects cancelled stays", () => {
  const result = checkInTransition("cancelled");
  assert.equal(result.ok, false);
  assert.match(result.error, /cancelled/i);
});

test("concurrent paths: manual mark then QR scan does not error", () => {
  const afterManualMark = checkInTransition("checked_in");
  assert.equal(afterManualMark.ok, true);
  assert.equal(afterManualMark.alreadyCheckedIn, true);
});