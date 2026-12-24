import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentProxy,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import worker from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import { useEffect, useState } from "react";
import { NoPreview } from "../NoPreview.js";
import { PdfPage } from "./PdfPage.js";

GlobalWorkerOptions.workerSrc = worker;

interface PdfPagesProps {
  id: string;
  name: string;
  bytes: Uint8Array;
}

export function PdfPages({ id, name, bytes }: PdfPagesProps) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    // It takes the bytes it gets away from the page.
    const task = getDocument({ data: bytes.slice() });
    task.promise.then(
      (opened) => {
        if (active) {
          setPdf(opened);
        }
      },
      () => {
        if (active) {
          setFailed(true);
        }
      },
    );
    return () => {
      active = false;
      void task.destroy();
    };
  }, [bytes]);

  if (failed) {
    return <NoPreview id={id} name={name} reason="This file could not be opened" />;
  }
  if (!pdf) {
    return <p className="m-auto text-sm text-text-muted">Loading…</p>;
  }
  return (
    <div role="region" aria-label={name} className="mx-auto h-fit w-full max-w-4xl space-y-3">
      {Array.from({ length: pdf.numPages }, (_, index) => (
        <PdfPage key={index} pdf={pdf} number={index + 1} />
      ))}
    </div>
  );
}
