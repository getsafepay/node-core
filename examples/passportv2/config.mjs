// Shared settings for the Passport v2 examples.

const HOSTS = {
  sandbox: "https://sandbox.api.getsafepay.com",
  development: "https://dev.api.getsafepay.com",
  production: "https://api.getsafepay.com",
};

/** The API host: SAFEPAY_HOST if set, else the one for SAFEPAY_ENV (sandbox). */
export const host =
  process.env.SAFEPAY_HOST || HOSTS[process.env.SAFEPAY_ENV || "sandbox"];

if (!host) {
  throw new Error(`unknown SAFEPAY_ENV ${process.env.SAFEPAY_ENV}`);
}

/** Reads a required environment variable. */
export function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set`);
  }

  return value;
}
