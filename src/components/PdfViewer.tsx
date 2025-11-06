"use client";

import React from "react";

type Props = {
  blobUrl: string;
  filename: string;
};

export default function PdfViewer({ blobUrl, filename }: Props) {
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div className="grid2" style={{ alignItems: "center" }}>
        <div>
          <div className="label">Processed file</div>
          <div>{filename}</div>
        </div>
        <a className="btn" href={blobUrl} download={filename}>
          Download
        </a>
      </div>

      <div className="hr"></div>

      {/* Simple inline PDF preview using the browser PDF renderer */}
      <div className="viewer">
        <object
          data={blobUrl}
          type="application/pdf"
          width="100%"
          height="100%"
        >
          <embed src={blobUrl} type="application/pdf" />
          <p>
            Your browser can’t display PDFs inline.{" "}
            <a href={blobUrl} download={filename}>
              Download the file
            </a>
            .
          </p>
        </object>
      </div>
    </div>
  );
}
