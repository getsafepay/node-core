declare module "@sfpy/node-core" {
  namespace Safepay {
    namespace Order {
      /** POST /order/passport/v2/token request. */
      interface PassportCreateParams {
        /** The checkout's tracker (track_...). */
        tracker: string;
        /** Defaults to "checkout", the only purpose there is. */
        purpose?: "checkout";
        /**
         * The merchant customer bound at setup (cus_...). Only that customer
         * may be named; naming another one is refused.
         */
        customer_id?: string;
        /** One of that customer's addresses, for this Passport only. */
        address_id?: string;
      }

      /** A Passport v2, sent as `Authorization: Bearer <token>`. */
      interface PassportToken {
        token: string;
        token_type: "Bearer";
        purpose: "checkout";
        tracker: string;
        /** The setup-bound customer, when there is one. */
        customer?: string;
        address?: string;
        /** Lifetime in seconds, at most 900. */
        expires_in: number;
        /** RFC 3339 expiry. */
        expires_at: string;
        /** Quick links only: the end of the current visit. */
        grant_expires_at?: string;
      }

      class Passport {
        /**
         * Exchanges the checkout secret this client was created with
         * (authType "checkout_secret") for a Passport.
         */
        create(
          params: PassportCreateParams,
          options?: any
        ): Promise<{ data: PassportToken }>;
      }
    }
  }
}
