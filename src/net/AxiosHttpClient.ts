import axios, { Method, AxiosResponse, AxiosError } from "axios";
import * as qs from "qs";
import { RequestHeaders, RequestData } from "../types.js";
import {
  HttpClient,
  HttpClientResponse,
  HttpClientResponseInterface,
} from "./HttpClient.js";

export class AxiosHttpClient extends HttpClient {
  /** @override. */
  getClientName(): string {
    return "node";
  }

  makeRequest(
    host: string,
    path: string,
    method: string,
    headers: RequestHeaders,
    requestData: RequestData,
    requestParams: RequestData,
    timeout: number
  ): Promise<HttpClientResponseInterface> {
    return axios
      .create()
      .request({
        timeout: timeout,
        method: method,
        url: `${host}${path}`,
        headers: headers,
        data: requestData,
        params: requestParams,
        paramsSerializer: (params: Record<string, any>) => {
          return qs.stringify(params, {
            arrayFormat: "indices",
            encode: false,
          });
        },
      })
      .then((response) => {
        return new AxiosHttpClientResponse(response);
      })
      .catch((error: AxiosError) => {
        if (error.response) {
          return new AxiosHttpClientResponse({
            status: error.response.status,
            headers: error.response.headers,
            data: errorPayload(error.response.status, error.response.data),
          });
        } else if (error.request) {
          return new AxiosHttpClientResponse({
            status: 500,
            headers: {},
            data: {
              message: "The request was made but no response was received",
            },
          });
        } else {
          return new AxiosHttpClientResponse({
            status: 500,
            headers: {},
            data: {
              message:
                "Something happened in setting up the request that triggered an Error",
            },
          });
        }
      });
  }
}

type Response = Omit<AxiosResponse, "statusText" | "config">;

/** The error data a failed response is turned into. */
export type ErrorPayload = {
  message: string;
  /** A stable error code, such as a Passport error's `invalid_token`. */
  code?: string;
  /** The response's `data`, such as a card decline's issuer details. */
  data?: unknown;
};

/** The most of a non-JSON error body kept in the message. */
const MAX_BODY_EXCERPT = 200;

/**
 * errorPayload turns a failed response's body into the SDK's error data.
 * The API answers in its envelope, `{ data, status: { errors, message, code } }`,
 * or with `{ error }` or `{ code, message }`. A gateway or proxy in front of
 * it can answer with HTML, plain text or no body at all; the message then
 * names the HTTP status and a short excerpt of the body, so the real failure
 * is never hidden.
 */
export function errorPayload(status: number, body: unknown): ErrorPayload {
  if (body && typeof body === "object") {
    const b = body as Record<string, any>;

    if (b.error) {
      return { message: b.error };
    }

    if (b.message) {
      return {
        message: b.message,
        ...(typeof b.code === "string" && b.code ? { code: b.code } : {}),
      };
    }

    if (b.status && typeof b.status === "object") {
      const errors: unknown[] = Array.isArray(b.status.errors)
        ? b.status.errors.filter((e: unknown) => typeof e === "string" && e)
        : [];
      const message = errors.length
        ? errors.join(", ")
        : (typeof b.status.message === "string" && b.status.message) ||
          `Request failed with status ${status}`;

      return {
        message,
        ...(typeof b.status.code === "string" && b.status.code
          ? { code: b.status.code }
          : {}),
        // Keep the API's `data` payload (e.g. card decline details:
        // response_code, merchant_advice) so it reaches SafepayError.data.
        ...(b.data != null ? { data: b.data } : {}),
      };
    }
  }

  const text =
    typeof body === "string" ? body.replace(/\s+/g, " ").trim() : "";

  if (!text) {
    return { message: `Request failed with status ${status}` };
  }

  const excerpt =
    text.length > MAX_BODY_EXCERPT
      ? `${text.slice(0, MAX_BODY_EXCERPT)}...`
      : text;

  return { message: `Request failed with status ${status}: ${excerpt}` };
}

export class AxiosHttpClientResponse
  extends HttpClientResponse
  implements HttpClientResponseInterface
{
  _res: Response;

  constructor(res: Response) {
    // @ts-ignore
    super(res.status, res.headers || {});
    this._res = res;
  }

  toJSON(): any {
    return new Promise((resolve) => resolve(this._res.data));
  }
}
