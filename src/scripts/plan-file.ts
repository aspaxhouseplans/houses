// Uploading a plan's PDF and making its locked preview. Used by Plan files and by the plan editing screen.
import { db } from './dash';
interface Slot { id: number; product_id: number; label: string }
export async function put(file: File, targets: Slot[]) {
  if (!/\.pdf$/i.test(file.name)) throw new Error('not a PDF'); if (file.size > 52428800) throw new Error('over 50 MB');
  const path = `${crypto.randomUUID()}.pdf`; const { error } = await db.storage.from('plans').upload(path, file, { contentType: 'application/pdf' }); if (error) throw new Error(error.message);
  const { data, error: e2 } = await db.from('product_files').update({ storage_path: path, size_bytes: file.size, uploaded_at: new Date().toISOString(), filename: file.name }).in('id', targets.map((t) => t.id)).select('id');
  if (e2 || !data?.length) throw new Error(e2?.message ?? 'could not be saved');
}
/** Makes the locked picture shoppers see. The BOQ is a table, so it is never used. */
export async function preview(file: Blob, targets: Slot[], page = 1) {
  const ids = [...new Set(targets.filter((t) => t.label !== 'Bill of quantities').map((t) => t.product_id))]; if (!ids.length) return;
  const { blurredPage } = await import('./preview'); const pic = await blurredPage(file, page);
  for (const id of ids) {
    const { error } = await db.storage.from('previews').upload(`${id}.jpg`, pic, { contentType: 'image/jpeg', upsert: true }); if (error) throw new Error(error.message);
    const { error: e2 } = await db.from('products').update({ preview_at: new Date().toISOString() }).eq('id', id); if (e2) throw new Error(e2.message);
  }
}
/** Uploads one PDF and says how it went. */
export async function send(file: File, slot: Slot) {
  await put(file, [slot]); try { await preview(file, [slot]); return 'Uploaded.'; } catch (e) { return `Uploaded, but no preview: ${(e as Error).message}.`; }
}
/** Deletes stored PDFs, but keeps any that another plan still uses. Call it after the plan's own record is cleared. */
export async function discard(paths: string[]) {
  const list = [...new Set(paths.filter(Boolean))]; if (!list.length) return; const { data, error } = await db.from('product_files').select('storage_path').in('storage_path', list); if (error) return;
  const used = new Set(data.map((d) => d.storage_path)); const free = list.filter((x) => !used.has(x)); if (free.length) await db.storage.from('plans').remove(free);
}
