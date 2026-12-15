import { SafepayResource } from "../../SafepayResource.js";
const safepayMethod = SafepayResource.method;

const issue = safepayMethod({
  method: "POST",
  path: "/passport/v2/token",
});

/**
 * Passport v2 issuance for a checkout page. The client must be created with
 * the tracker's checkout secret (authType "checkout_secret"); the Passport it
 * returns is then used as a Bearer token (authType "jwt") for the checkout's
 * API calls. Each call returns a new Passport of at most 15 minutes, so the
 * page calls it again on every visit and before its Passport expires.
 */
export const Passport = SafepayResource.extend({
  basePath: "/order",

  /**
   * Gets a Passport for params.tracker. purpose defaults to "checkout", the
   * only purpose there is.
   */
  create(
    this: unknown,
    params: Record<string, unknown> = {},
    ...rest: unknown[]
  ): Promise<any> {
    return issue.call(this, { purpose: "checkout", ...params }, ...rest);
  },
});
