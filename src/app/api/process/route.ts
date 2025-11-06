export const runtime = "nodejs"; // we need Node runtime for streams/Blob

import { NextRequest } from "next/server";

/**
 * Proxies the multipart/form-data to the FastAPI backend.
 * Adds X-API-Key from server env. Returns either a JSON response (application/json)
 * or the processed PDF (application/pdf) exactly as received from the backend.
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

  // Read incoming multipart form (file + optional dropbox_path)
  const incoming = await req.formData();
  const file = incoming.get("file");
  const dropboxPath = incoming.get("dropbox_path");

  if (!(file instanceof Blob)) {
    return new Response(JSON.stringify({ error: "Missing 'file' upload" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  // Prepare form data for backend
  const form = new FormData();
  form.set("file", file, (file as File).name || "upload.pdf");
  if (typeof dropboxPath === "string" && dropboxPath.trim() !== "") {
    // NOTE: FastAPI /process currently expects dropbox_path as a query param (or Form if you change it).
    // We'll send it as a query param to be 100% compatible with your current code.
  }

  // Build URL with optional dropbox_path as query param (matches current FastAPI signature)
  const url = new URL("/process", backendUrl);
  if (typeof dropboxPath === "string" && dropboxPath.trim() !== "") {
    url.searchParams.set("dropbox_path", dropboxPath.trim());
  }

  // Call backend
  const res = await fetch(url.toString(), {
    method: "POST",
    headers: {
      "X-API-Key": apiKey,
    },
    body: form,
  });

  // Pass through body and headers unchanged
  const contentType = res.headers.get("content-type") || "";
  const resHeaders = new Headers(res.headers);

  // Ensure no CORS confusion between server and client
  resHeaders.delete("access-control-allow-origin");
  resHeaders.delete("access-control-allow-credentials");

  // Stream back directly
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers: resHeaders,
  });
}
