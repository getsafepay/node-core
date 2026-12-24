// A Passport session for a checkout page: exchanges the checkout secret for a
// Passport, and renews it before it expires.
//
// A Passport lasts at most 15 minutes (expires_in seconds). Each exchange
// returns a new one, so the page exchanges again at three quarters of the
// lifetime and keeps paying with the newest Passport.

import Safepay from "@sfpy/node-core";

/** Renew when this share of the Passport's lifetime has passed. */
export const RENEW_AT = 0.75;

/** Retry delay after a renewal that failed for a reason other than a 4xx. */
export const RETRY_MS = 5_000;

/**
 * Exchanges checkoutSecret for a Passport for tracker. options may name the
 * customer bound at setup (customerId) and one of their addresses (addressId).
 */
export async function exchange(host, tracker, checkoutSecret, options = {}) {
  // This client sends only X-SFPY-CHECKOUT-SECRET: the exchange refuses a
  // request that carries any other credential.
  const checkout = new Safepay(checkoutSecret, {
    authType: "checkout_secret",
    host,
  });

  const { data } = await checkout.order.passport.create({
    tracker,
    ...(options.customerId ? { customer_id: options.customerId } : {}),
    ...(options.addressId ? { address_id: options.addressId } : {}),
  });

  return { token: data.token, expiresIn: data.expires_in };
}

/**
 * Starts a session: gets the first Passport, then renews it on a timer.
 * Resolves once the first Passport arrives.
 *
 * client() returns a node-core client for the current Passport; call it for
 * each request rather than keeping one, so requests after a renewal use the
 * new Passport. onEnd(error) runs once when the session stops on its own:
 * with no error when the tracker is no longer payable after a Passport was
 * issued (for example, its payment was captured), else with the error.
 */
export async function startPassportSession({
  host,
  tracker,
  checkoutSecret,
  customerId,
  addressId,
  onEnd = () => {},
}) {
  let current;
  let timer;
  let stopped = false;

  const create = () =>
    exchange(host, tracker, checkoutSecret, { customerId, addressId });

  const schedule = (ms) => {
    clearTimeout(timer);
    if (!stopped) {
      timer = setTimeout(renew, ms);
    }
  };

  const stop = () => {
    stopped = true;
    clearTimeout(timer);
  };

  async function renew() {
    try {
      const next = await create();
      if (stopped) {
        return;
      }

      current = { ...next, client: clientFor(host, next.token) };
      schedule(next.expiresIn * 1000 * RENEW_AT);
    } catch (error) {
      if (stopped) {
        return;
      }

      // The checkout is over, as when its payment was captured: there is
      // nothing left to pay, so end without an error.
      if (error.code === "tracker_not_payable") {
        stop();
        onEnd();

        return;
      }

      // Other 4xx answers will not change on retry: a wrong checkout secret
      // (invalid_checkout_secret) or a payment in progress under another
      // visit (checkout_in_progress).
      if (error.status >= 400 && error.status < 500) {
        stop();
        onEnd(error);

        return;
      }

      schedule(RETRY_MS);
    }
  }

  // The first Passport: any failure here goes to the caller, a not payable
  // tracker included.
  const first = await create();
  current = { ...first, client: clientFor(host, first.token) };
  schedule(first.expiresIn * 1000 * RENEW_AT);

  return {
    client: () => current.client,
    token: () => current.token,
    stop,
  };
}

/** A node-core client that sends token as its Bearer Passport. */
function clientFor(host, token) {
  return new Safepay(token, { authType: "jwt", host });
}
