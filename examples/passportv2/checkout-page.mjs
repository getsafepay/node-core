// Step 2, on the checkout page: exchange the checkout secret for a Passport
// and call the API with it.
//
// In a browser, this runs in the page that got SAFEPAY_TRACKER and
// SAFEPAY_CHECKOUT_SECRET from the merchant's backend. Keep both, and every
// Passport, out of URLs, logs and localStorage.
//
// Run: eval "$(node merchant-backend.mjs)" && node checkout-page.mjs

import Safepay from "@sfpy/node-core";
import { host, required } from "./config.mjs";
import { startPassportSession } from "./passport-session.mjs";

// order's tracker status route. node-core has no resource for it, so the
// example defines one: GET /order/payments/v3/{tracker}/status. It accepts a
// Passport and returns only that Passport's own tracker.
const TrackerStatus = Safepay.SafepayResource.extend({
  basePath: "/order",

  fetch: Safepay.SafepayResource.method({
    method: "GET",
    path: "/payments/v3/{tracker}/status",
  }),
});

const tracker = required("SAFEPAY_TRACKER");

let session;
try {
  session = await startPassportSession({
    host,
    tracker,
    checkoutSecret: required("SAFEPAY_CHECKOUT_SECRET"),
    // Optional: the customer bound at setup and one of their addresses.
    customerId: process.env.SAFEPAY_CUSTOMER,
    addressId: process.env.SAFEPAY_ADDRESS,
    onEnd: (error) => {
      if (error) {
        console.error(`Passport session ended: ${error.code ?? error.message}`);
      }
    },
  });
} catch (error) {
  // Errors carry the API's stable code, e.g. invalid_checkout_secret,
  // tracker_not_payable or checkout_in_progress.
  console.error(`could not get a Passport: ${error.status} ${error.code ?? error.message}`);
  process.exit(1);
}

try {
  // Read the tracker with the current Passport.
  const status = new TrackerStatus(session.client());
  const { data } = await status.fetch(tracker);

  console.log(`tracker ${data.tracker.token} is ${data.tracker.state}`);
  console.log(`next action: ${data.tracker.next_actions?.CYBERSOURCE?.kind ?? "none"}`);

  // Payment steps go through the same client, e.g. the card payment:
  //
  //   await session.client().order.tracker.action(tracker, {
  //     payload: { ... },
  //   });
  //
  // Take session.client() for every call: after a renewal it returns a client
  // with the new Passport.
} finally {
  session.stop();
}
