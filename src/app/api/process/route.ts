export const runtime = "nodejs"; // we need Node runtime for streams/Blob

import { NextRequest } from "next/server";

/**
 * Proxies the multipart/form-data to the FastAPI backend.
 * Adds X-API-Key from server env. Returns either a JSON response (application/json)
 * or the processed PDF (application/pdf) exactly as received from the backend.
 *
 * NOTE: changed to stream the incoming body directly to the backend (no req.formData())
 * and added `duplex: "half"` so Node's fetch can send a streaming body.
 */
export async function POST(req: NextRequest) {
  const backendUrl = process.env.BACKEND_URL;
  const apiKey = process.env.BACKEND_API_KEY;

  if (!backendUrl || !apiKey) {
    return new Response(
      JSON.stringify({ error: "Server misconfiguration: BACKEND_URL or BACKEND_API_KEY missing." }),
      { status: 500, headers: { "content-type": "application/json" } }
    );
  }

  try {
    // Build target URL and preserve any incoming query params (e.g. dropbox_path)
    const target = new URL("/process", backendUrl);
    const incomingUrl = new URL(req.url);
    incomingUrl.searchParams.forEach((v, k) => target.searchParams.set(k, v));

    // Forward Content-Type (multipart boundary) if present
    const incomingContentType = req.headers.get("content-type");
    const forwardHeaders: Record<string, string> = {
      "X-API-Key": apiKey,
    };
    if (incomingContentType) forwardHeaders["content-type"] = incomingContentType;

    // Stream body directly to backend. duplex: "half" required for Node fetch with streaming body.
    const backendRes = await fetch(target.toString(), {
      method: "POST",
      headers: forwardHeaders,
      body: req.body,
      // allow streaming body in Node 18+ / Next runtime
      // @ts-ignore - runtime fetch supports this option
      duplex: "half",
    });

    // Pass through headers (clean up hop-by-hop/CORS headers)
    const resHeaders = new Headers(backendRes.headers);
    resHeaders.delete("access-control-allow-origin");
    resHeaders.delete("access-control-allow-credentials");

    return new Response(backendRes.body, {
      status: backendRes.status,
      statusText: backendRes.statusText,
      headers: resHeaders,
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: String(err?.message || err) }), {
      status: 502,
      headers: { "content-type": "application/json" },
    });
  }
}
