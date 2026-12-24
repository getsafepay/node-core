# Safepay Node.js Library

The Safepay Node library provides convenient access to the Safepay API from
applications written in server-side JavaScript.

## Requirements

Node 12 or higher.

## Installation

Install the package with:

```sh
pnpm add @sfpy/node-core
```

## Usage

The package can either be configured with your account's secret key or your
current JWT session token. The production secret key is available in the [Safepay Dashboard][api-keys], while the sandbox secret key is available in the [Sandbox Safepay Dashboard][sandbox-api-keys].
Require it with the key's value:

<!-- prettier-ignore -->
```js
const safepay = require('@sfpy/node-core')('12aslkad...', {
  authType: 'secret', // 'secret', 'jwt' or 'checkout_secret' depending on what you provide
  host: 'https://api.getsafepay.com' // can be configured to our sandbox host for test transactions
});

safepay.customers.object.create({
  "first_name": "Hassan",
  "last_name": "Zaidi",
  "email": "hzaidi@getsafepay.com",
  "phone_number": "+923331234567",
  "country": "PK",
  "is_guest": false
})
  .then(customer => console.log(customer.data.token))
  .catch(error => console.error(error));
```

Or using ES modules and `async`/`await`:

```js
import Safepay from "@sfpy/node-core";
const safepay = new Safepay("12aslkad...", {
  authType: "secret", // 'secret', 'jwt' or 'checkout_secret' depending on what you provide
  host: "https://api.getsafepay.com", // can be configured to our sandbox host for test transactions
});

try {
  const customer = await safepay.customers.object.create({
    first_name: "Hassan",
    last_name: "Zaidi",
    email: "hzaidi@getsafepay.com",
    phone_number: "+923331234567",
    country: "PK",
    is_guest: false,
  });

  console.log(customer.data.token);
} catch (error) {
  console.log(error);
}
```

### Using Promises

Every method returns a chainable promise which can be used instead of a regular
callback:

```js
// Create a new customer and then create an invoice item then invoice it:
safepay.customers.object
  .create({
    first_name: "Hassan",
    last_name: "Zaidi",
    email: "hzaidi@getsafepay.com",
    phone_number: "+923331234567",
    country: "PK",
    is_guest: false,
  })
  .then(({ data }) => {
    // have access to the customer object
  });
```

## Passport v2 (checkout pages)

A checkout page authenticates with a Passport: a short-lived token scoped to
one tracker. The merchant's backend creates the tracker with its secret key
and passes the returned `checkout_secret` (`cks_...`) to the page. The page
exchanges it for a Passport, then uses the Passport as a Bearer token:

```js
import Safepay from "@sfpy/node-core";

// 1. Merchant backend: create the tracker. The response carries
//    data.tracker.checkout_secret.
const merchant = new Safepay(process.env.SAFEPAY_SECRET_KEY, {
  authType: "secret",
  host: "https://sandbox.api.getsafepay.com",
});
const { data: setup } = await merchant.payments.session.setup({ /* ... */ });

// 2. Checkout page: exchange the checkout secret for a Passport. Call this
//    on every visit and before the Passport expires (expires_in seconds,
//    at most 900); each call returns a new Passport.
const checkout = new Safepay(checkoutSecret, {
  authType: "checkout_secret",
  host: "https://sandbox.api.getsafepay.com",
});
const { data: passport } = await checkout.order.passport.create({
  tracker: setup.tracker.token,
  // Optional: the customer bound at setup, and one of their addresses.
  // customer_id: "cus_...",
  // address_id: "address_...",
});

// 3. Checkout page: call the API with the Passport.
const safepay = new Safepay(passport.token, {
  authType: "jwt",
  host: "https://sandbox.api.getsafepay.com",
});
await safepay.order.tracker.action(setup.tracker.token, { /* ... */ });
```

The checkout secret client sends only `X-SFPY-CHECKOUT-SECRET`; the endpoint
refuses a request carrying any other credential. Keep the checkout secret and
the Passport out of URLs, logs and `localStorage`.

Runnable examples, including renewing the Passport before it expires and
handling its error codes, are in
[examples/passportv2](examples/passportv2/README.md).

### Errors

Failed requests reject with a `SafepayError` subclass that carries `status`,
`message`, and when the API sends them, `code` (a stable code such as
`invalid_token`, `token_expired` or `checkout_in_progress`) and `data`. A
response that is not the API's JSON (for example a gateway's HTML error page)
still rejects with its HTTP status and a short excerpt of the body.

## Configuration

### Initialize with config object

The package can be initialized with several options:

```js
const safepay = Safepay("sk_test_...", {
  timeout: 1000,
  host: "https://sandbox.api.getsafepay.com",
  authType: "secret",
});
```

| Option     | Default                        | Description                                         |
| ---------- | ------------------------------ | --------------------------------------------------- |
| `timeout`  | 80000                          | Maximum time each request can take in ms.           |
| `host`     | `'https://api.getsafepay.com'` | Host that requests are made to.                     |
| `authType` | `secret`                       | `secret` (merchant secret key), `jwt` (session token or Passport) or `checkout_secret` (checkout secret, for `order.passport.create` only) |

[api-keys]: https://getsafepay.com/dashboard/developers/api
[sandbox-api-keys]: https://sandbox.api.getsafepay.com/dashboard/developers/api
