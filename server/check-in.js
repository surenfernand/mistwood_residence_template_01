/**
 * Staff QR / admin check-in state machine (booking stay status on `bookings.status`).
 */

export function describeCheckInState(bookingStatus) {
  const status = String(bookingStatus || "").toLowerCase();
  if (status === "confirmed") {
    return {
      canCheckIn: true,
      alreadyCheckedIn: false,
      blockedReason: null,
      guestMessage: null,
    };
  }
  if (status === "checked_in") {
    return {
      canCheckIn: false,
      alreadyCheckedIn: true,
      blockedReason: null,
      guestMessage: "This guest is already checked in. No further action is needed.",
    };
  }
  if (status === "checked_out") {
    return {
      canCheckIn: false,
      alreadyCheckedIn: false,
      blockedReason: "This stay has already been checked out.",
      guestMessage: "This stay has already been checked out. Check-in is no longer available.",
    };
  }
  if (status === "cancelled") {
    return {
      canCheckIn: false,
      alreadyCheckedIn: false,
      blockedReason: "This reservation was cancelled.",
      guestMessage: "This reservation was cancelled. Check-in is not available.",
    };
  }
  return {
    canCheckIn: false,
    alreadyCheckedIn: false,
    blockedReason: `Check-in is not available while the stay status is ${status.replaceAll("_", " ")}.`,
    guestMessage: `Check-in is only available when the stay status is Confirmed (current: ${status.replaceAll("_", " ")}).`,
  };
}

/**
 * @param {string} currentStatus
 * @returns {{ ok: true, alreadyCheckedIn: boolean } | { ok: false, error: string, status: number }}
 */
export function checkInTransition(currentStatus) {
  const state = describeCheckInState(currentStatus);
  if (state.canCheckIn) {
    return { ok: true, alreadyCheckedIn: false };
  }
  if (state.alreadyCheckedIn) {
    return { ok: true, alreadyCheckedIn: true };
  }
  return {
    ok: false,
    error: state.blockedReason || "Check-in is not available for this booking.",
    status: 400,
  };
}