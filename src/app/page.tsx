"use client";

import React, { useState } from "react";
import UploadForm from "@/components/UploadForm";
import PdfViewer from "@/components/PdfViewer";

type ProcessJson = {
  filename?: string;
  locked?: boolean;
  size_before?: number;
  size_after?: number;
  uploaded_path?: string;
  [k: string]: any;
};

export default function Page() {
  const [blobUrl, setBlobUrl] = useState<string>();
  const [filename, setFilename] = useState<string>("processed.pdf");
  const [json, setJson] = useState<ProcessJson | null>(null);

  function handleResult(payload: {
    blobUrl?: string;
    filename?: string;
    json?: any;
  }) {
    if (payload.blobUrl) {
      setBlobUrl(payload.blobUrl);
      setFilename(payload.filename || "processed.pdf");
      setJson(null);
    } else if (payload.json) {
      setBlobUrl(undefined);
      setJson(payload.json);
    }
  }

  return (
    <div className="container">
      <h1 style={{ margin: 0, fontSize: 32, letterSpacing: 0.2 }}>
        PDF Processor Frontend
      </h1>
      <p className="helper" style={{ marginTop: 8 }}>
        Connects to your FastAPI backend at <code>BACKEND_URL</code>.
      </p>

      <UploadForm onResult={handleResult} />

      {blobUrl && <PdfViewer blobUrl={blobUrl} filename={filename} />}

      {json && (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="label">Response (JSON)</div>
          <pre style={{ whiteSpace: "pre-wrap" }}>
            {JSON.stringify(json, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
