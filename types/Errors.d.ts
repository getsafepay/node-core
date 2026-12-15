declare module "@sfpy/node-core" {
    namespace Safepay {
        type SafepayRawError = {
            message?: string;
            status?: number;
            data?: unknown;
            code?: string;
        };
        namespace errors {
            class SafepayError extends Error {
                constructor(raw: SafepayRawError, type: string | null);
                readonly message: string;
                readonly type: string;
                readonly headers?: { [header: string]: string };
                readonly status?: number;
                /**
                 * The error response's `data` payload, when the API sent one,
                 * e.g. a card decline's issuer details.
                 */
                readonly data?: unknown;
                /**
                 * The API's stable error code, when it sent one, e.g. a
                 * Passport v2 error's `invalid_token` or `checkout_in_progress`.
                 */
                readonly code?: string;
            }
            class SafepayInvalidRequestError extends SafepayError {
                constructor(raw: SafepayRawError);
                readonly type: 'SafepayInvalidRequestError';
            }
            class SafepayAPIError extends SafepayError {
                constructor(raw: SafepayRawError);
                readonly type: 'SafepayAPIError';
            }
            class SafepayAuthenticationError extends SafepayError {
                constructor(raw: SafepayRawError);
                readonly type: 'SafepayAuthenticationError';
            }
            class SafepayConflictError extends SafepayError {
                constructor(raw: SafepayRawError);
                readonly type: 'SafepayConflictError';
            }
            class SafepayUnknownError extends SafepayError {
                constructor(raw: SafepayRawError);
                readonly type: 'SafepayUnknownError';
            }
        }
    }
}
