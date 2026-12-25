import { NextRequest } from "next/server";

export type Options = {
  method?: string;
  body?: unknown;
  cookie?: string;
  params?: Record<string, string>;
  headers?: Record<string, string>;
};

/** Calls a route handler. A FormData body is sent the way a browser does. */
export async function send(handler: unknown, options: Options = {}) {
  const { method = "GET", body, cookie, params = {}, headers } = options;
  const encoded =
    body === undefined
      ? undefined
      : new Response(body instanceof FormData ? body : JSON.stringify(body));
  const bytes = encoded && (await encoded.arrayBuffer());
  const request = new NextRequest("http://localhost:3000/api/test", {
    method,
    body: bytes,
    headers: {
      ...(cookie && { cookie }),
      ...(encoded && {
        "content-type": encoded.headers.get("content-type") ?? "",
        "content-length": String(bytes?.byteLength),
      }),
      ...headers,
    },
  });

  return (handler as (r: NextRequest, c: object) => Promise<Response>)(
    request,
    { params: Promise.resolve(params) },
  );
}
