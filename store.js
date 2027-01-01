// Saves everything in this browser only (IndexedDB). Nothing is sent anywhere.
// Each item is one record: a sermon code, "_plan", "_nt" or "_bible".
window.local = (() => {
  const wrap = r => new Promise((y, n) => { r.onsuccess = () => y(r.result); r.onerror = () => n(r.error); });
  const fail = e => ({ code: e?.name === "QuotaExceededError" ? "quota_exceeded" : "unavailable", message: String(e) });
  const merge = (a, b) => {
    const o = { ...a };
    for (const k in b) {
      const v = b[k], plain = x => x && typeof x === "object" && !Array.isArray(x);
      o[k] = plain(v) && plain(o[k]) ? merge(o[k], v) : v;
    }
    return o;
  };
  const other = "BroadcastChannel" in self ? new BroadcastChannel("sermons") : null;
  let listeners = [], opening;
  const open = () => opening ??= new Promise((y, n) => {
    const r = indexedDB.open("daily-sermon-listener", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("items");
    r.onsuccess = () => y(r.result);
    r.onerror = () => n(r.error);
  });
  async function change(fn) {
    try {
      const t = (await open()).transaction("items", "readwrite"), s = t.objectStore("items");
      const done = new Promise((y, n) => { t.oncomplete = y; t.onabort = t.onerror = () => n(t.error); });
      await fn(s);
      await done;
    } catch (e) { throw fail(e); }
    other?.postMessage(1);
    await tell();
  }
  async function tell() {
    const s = (await open()).transaction("items").objectStore("items");
    const [k, v] = await Promise.all([wrap(s.getAllKeys()), wrap(s.getAll())]);
    const snap = { docs: k.map((id, i) => ({ id, data: () => v[i] })), metadata: { fromCache: false } };
    for (const f of listeners) f(snap);
  }
  if (other) other.onmessage = () => tell().catch(() => {});
  const items = {
    doc: id => ({
      set: d => change(s => wrap(s.put(d, id))),
      update: d => change(async s => wrap(s.put(merge((await wrap(s.get(id))) || {}, d), id))),
      delete: () => change(s => wrap(s.delete(id)))
    }),
    onSnapshot(next, error) { listeners.push(next); tell().catch(e => error(fail(e))); }
  };
  async function save({ filename, data }) {
    const file = new File([data], filename, { type: filename.endsWith(".json") ? "application/json" : "text/plain" });
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (ios && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file); a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  return { items, save };
})();
