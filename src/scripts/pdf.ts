// Reads a PDF in the browser: how many pages, and how big the first one is.
import * as pdfjs from 'pdfjs-dist';
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjs.GlobalWorkerOptions.workerSrc = worker;
export async function openPdf(file: Blob) {
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try { const doc = await task.promise; const v = (await doc.getPage(1)).getViewport({ scale: 1 }); return { pages: doc.numPages, width: v.width, height: v.height }; } finally { await task.destroy(); }
}
