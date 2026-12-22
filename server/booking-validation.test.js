import test from "node:test";
import assert from "node:assert/strict";
import { isDay, isEmail, nightCount, parseGuestCount, readGuestCount } from "./booking-validation.js";

test("email validation rejects malformed addresses", () => {
  for (const email of [
    "a@b..com",
    ".a@b.com",
    "a@b.com.",
    "mailto:a@b.com",
    "<a@b.com>",
    "a@b.com;",
    "a@b.c",
    "qa@.example.com",
    "qa@example.com/",
    "qa@-example.com",
    "qa@example.com#x",
  ]) {
    assert.equal(isEmail(email), false, email);
  }
  assert.equal(isEmail("qa.guest@example.com"), true);
  assert.equal(isEmail("QA.Mixed@Example.COM"), true);
});

test("calendar dates must be real days", () => {
  assert.equal(isDay("2027-02-28"), true);
  assert.equal(isDay("2028-02-29"), true);
  assert.equal(isDay("2027-02-29"), false);
  assert.equal(isDay("2027-02-31"), false);
  assert.equal(isDay("2027-00-10"), false);
  assert.equal(isDay("2027-13-01"), false);
  assert.equal(nightCount("2027-03-10", "2027-03-12"), 2);
});

test("guest counts must be positive integers", () => {
  assert.equal(readGuestCount(9), "9");
  assert.equal(parseGuestCount(9), 9);
  assert.equal(parseGuestCount("2"), 2);
  assert.equal(parseGuestCount("0"), null);
  assert.equal(parseGuestCount("8.5"), null);
  assert.equal(parseGuestCount(""), 1);
});
