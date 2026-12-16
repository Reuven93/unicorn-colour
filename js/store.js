// Saves her pictures on the iPad (IndexedDB), so they are still there tomorrow.
const DB = 'unicorn-colour', ST = 'art';
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id' });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
function tx(mode, fn) {
  return db().then((d) => new Promise((res, rej) => {
    const t = d.transaction(ST, mode), s = t.objectStore(ST);
    const q = fn(s);
    t.oncomplete = () => res(q && q.result);
    t.onerror = () => rej(t.error);
  }));
}
export const put = (rec) => tx('readwrite', (s) => s.put(rec));
export const get = (id) => tx('readonly', (s) => s.get(id));
export const all = () => tx('readonly', (s) => s.getAll()).then((a) => (a || []).sort((x, y) => y.updated - x.updated));
export const newId = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
