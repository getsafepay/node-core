// Step 1, on the merchant's backend: create the tracker with the secret key.
//
// The setup response carries the tracker's checkout secret (cks_...). The
// backend passes the tracker token and the checkout secret to its checkout
// page, and nothing else: the secret key never leaves the backend.
//
// Run: SAFEPAY_SECRET_KEY=... SAFEPAY_API_KEY=... node merchant-backend.mjs

import Safepay from "@sfpy/node-core";
import { fileURLToPath } from "node:url";
import { host, required } from "./config.mjs";

/**
 * Creates a tracker and returns what the checkout page needs: the tracker
 * token and its checkout secret.
 */
export async function createCheckout({ amount, currency, customer } = {}) {
  const merchant = new Safepay(required("SAFEPAY_SECRET_KEY"), {
    authType: "secret",
    host,
  });

  const { data } = await merchant.payments.session.setup({
    merchant_api_key: required("SAFEPAY_API_KEY"),
    intent: "CYBERSOURCE",
    mode: "payment",
    entry_mode: "raw",
    currency: currency ?? "PKR",
    amount: amount ?? 5000,
    // Optional: bind one of your customers (cus_...) to the tracker. The
    // checkout page may then name the same customer in its Passport.
    ...(customer ? { user: customer } : {}),
  });

  const { token, checkout_secret: checkoutSecret } = data.tracker;
  if (typeof checkoutSecret !== "string" || !checkoutSecret.startsWith("cks_")) {
    throw new Error("setup returned no checkout_secret: Passport v2 is not enabled");
  }

  return { tracker: token, checkoutSecret };
}

// Run directly: prints the values to hand to checkout-page.mjs. A real backend
// sends them to its own page instead; never log a checkout secret.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const checkout = await createCheckout({
    customer: process.env.SAFEPAY_CUSTOMER,
  });

  console.log(`export SAFEPAY_TRACKER=${checkout.tracker}`);
  console.log(`export SAFEPAY_CHECKOUT_SECRET=${checkout.checkoutSecret}`);
}
