# Passport v2 examples

A checkout page pays with a Passport: a short-lived token scoped to one
tracker. The flow has two sides:

1. **Merchant backend** ([merchant-backend.mjs](merchant-backend.mjs)) creates
   the tracker with its secret key. The setup response carries the tracker's
   checkout secret (`cks_...`). The backend passes the tracker token and the
   checkout secret to its checkout page.
2. **Checkout page** ([checkout-page.mjs](checkout-page.mjs)) exchanges the
   checkout secret for a Passport (`order.passport.create`) and calls the API
   with the Passport as a Bearer token.

[passport-session.mjs](passport-session.mjs) holds the part every checkout
page needs: the exchange, and renewal before the Passport expires.

## Rules

- **The secret key stays on the backend.** The page only ever sees the
  tracker token and the checkout secret.
- **The exchange sends only the checkout secret.** Create its client with
  `authType: "checkout_secret"`. The API refuses an exchange that carries any
  other credential (`ambiguous_credentials`).
- **A Passport lasts at most 15 minutes** (`expires_in` seconds). Each
  exchange returns a new one. Exchange on every visit, and again before it
  expires: the example renews at three quarters of its lifetime.
- **Use the newest Passport for every call.** Take `session.client()` for each
  request rather than keeping a client.
- **`customer_id` must be the customer bound at setup.** Leave it out when
  setup bound none; naming another customer is refused.
- **Keep secrets out of URLs, logs and `localStorage`.** That covers the
  checkout secret and every Passport.

## Errors

Failed calls reject with a `SafepayError` that carries `status` and, from the
Passport v2 API, a stable `code`:

| Code | Status | Meaning | What to do |
| --- | --- | --- | --- |
| `invalid_checkout_secret` | 401 | Wrong secret, or unknown tracker | Stop; get a new checkout from the backend |
| `tracker_not_payable` | 409 | The tracker can no longer be paid, e.g. its payment was captured | Stop. After a Passport was issued, this ends the checkout without an error |
| `checkout_in_progress` | 409 | A payment is in progress under another visit | Stop and show the checkout as busy |
| `ambiguous_credentials` | 400 | The exchange carried another credential too | Fix the client: use `authType: "checkout_secret"` |
| `passport_disabled`, `authorization_unavailable` | 503 | Passport v2 is off, or a dependency failed | Retry later |

The session in [passport-session.mjs](passport-session.mjs) retries a failed
renewal after 5 seconds unless the answer was a 4xx.

## Running

Build the package once from the repository root (`pnpm install && pnpm
build`), so `@sfpy/node-core` resolves to this checkout. Then, from this
folder:

```sh
export SAFEPAY_ENV=sandbox            # or development, production
export SAFEPAY_SECRET_KEY=...         # the merchant's secret key
export SAFEPAY_API_KEY=...            # the merchant's API key (sec_...)

# Step 1: create a tracker; prints SAFEPAY_TRACKER and SAFEPAY_CHECKOUT_SECRET.
eval "$(node merchant-backend.mjs)"

# Step 2: exchange the secret for a Passport and read the tracker with it.
node checkout-page.mjs
```

Optional variables:

- `SAFEPAY_HOST`: an API host other than the environment's.
- `SAFEPAY_CUSTOMER`: a customer (`cus_...`) to bind at setup and name in the
  Passport.
- `SAFEPAY_ADDRESS`: one of that customer's addresses, for the Passport.

`merchant-backend.mjs` prints the checkout secret only so the two steps can
run from a terminal. A real backend sends it to its own page and never logs
it.
