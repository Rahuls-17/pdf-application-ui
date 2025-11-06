"use client";

import React, { useState } from "react";

type Props = {
  onResult: (payload: {
    blobUrl?: string;
    filename?: string;
    json?: any;
  }) => void;
};

export default function UploadForm({ onResult }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [dropboxPath, setDropboxPath] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string>("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    if (!file) {
      setMessage("Please choose a PDF first.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      if (dropboxPath.trim()) {
        fd.set("dropbox_path", dropboxPath.trim()); // picked up by our proxy as query param
      }

      const res = await fetch("/api/process", {
        method: "POST",
        body: fd,
      });

      const ct = res.headers.get("content-type") || "";

      if (!res.ok) {
        let err = "Upload failed";
        try {
          const j = await res.json();
          err = j?.error || j?.detail || JSON.stringify(j);
        } catch {
          // ignore
        }
        throw new Error(err);
      }

      // If backend returns PDF, show and allow download
      if (ct.includes("application/pdf")) {
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);

        // Try to extract filename from Content-Disposition
        const cd = res.headers.get("content-disposition") || "";
        const match = /filename\*?=(?:UTF-8'')?([^;]+)/i.exec(cd);
        const filename = match
          ? decodeURIComponent(match[1].replace(/"/g, ""))
          : "processed.pdf";

        onResult({ blobUrl, filename });
        setMessage("Processed PDF ready.");
      } else {
        // JSON outcome (e.g., locked or uploaded to Dropbox)
        const json = await res.json();
        onResult({ json });
        setMessage("Got response.");
      }
    } catch (err: any) {
      setMessage(err?.message || "Something went wrong.");
      onResult({ json: { error: err?.message || "Unknown error" } });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="row card" style={{ gap: 16 }}>
      <div className="row" style={{ gap: 8 }}>
        <label className="label">Choose PDF</label>
        <input
          className="input"
          type="file"
          accept="application/pdf"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
        <div className="helper">Select a .pdf file to process.</div>
      </div>

      <div className="row" style={{ gap: 8 }}>
        <label className="label">Dropbox path (optional)</label>
        <input
          className="input"
          type="text"
          placeholder="/Apps/your-folder/processed.pdf"
          value={dropboxPath}
          onChange={(e) => setDropboxPath(e.target.value)}
        />
        <div className="helper">
          If provided, the backend uploads to Dropbox and returns JSON (no file
          to download).
        </div>
      </div>

      <div className="grid2">
        <div className="helper"></div>
        <button className="btn" disabled={submitting}>
          {submitting ? "Processing…" : "Upload & Process"}
        </button>
      </div>

      {message && <div className="helper">{message}</div>}
    </form>
  );
}
