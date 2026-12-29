// Turns one page of a plan PDF into a blurred picture that is safe to publish.
// The detail is thrown away here, by shrinking the page first, so nobody can sharpen it again.
import * as pdfjs from 'pdfjs-dist';
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjs.GlobalWorkerOptions.workerSrc = worker;

const SMALL = 150; // pixels across: walls and furniture show, words and measurements do not
const canvas = (w: number, h: number) => {
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
  const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
  return { c, x };
};

export async function blurredPage(file: Blob, pageNumber = 1): Promise<Blob> {
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const doc = await task.promise;
    if (pageNumber < 1 || pageNumber > doc.numPages) throw new Error(`this PDF has ${doc.numPages} pages`);
    const page = await doc.getPage(pageNumber); const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 1200 / base.width });
    const big = canvas(viewport.width, viewport.height); await page.render({ canvas: big.c, viewport }).promise;
    let from = big.c; // halve step by step, so thin lines fade evenly instead of vanishing
    while (from.width > SMALL * 2) { const s = canvas(from.width / 2, from.height / 2); s.x.drawImage(from, 0, 0, s.c.width, s.c.height); from = s.c; }
    const tiny = canvas(SMALL, (SMALL * from.height) / from.width); tiny.x.drawImage(from, 0, 0, tiny.c.width, tiny.c.height);
    const out = canvas(900, (900 * tiny.c.height) / tiny.c.width); out.x.drawImage(tiny.c, 0, 0, out.c.width, out.c.height);
    return await new Promise((ok, no) => out.c.toBlob((b) => (b ? ok(b) : no(new Error('the picture could not be made'))), 'image/jpeg', 0.8));
  } finally { await task.destroy(); }
}
