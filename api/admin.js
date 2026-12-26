const { put, get, list } = require("@vercel/blob");
const crypto = require("crypto");
const config = require("./_config.js");
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 32);
async function read(path) {
  const r = await get(path, { access: "private", useCache: false }).catch(e => { if (/not.?found/i.test(e.name + e.message)) return null; throw e; });
  return r && r.stream ? Buffer.from(await new Response(r.stream).arrayBuffer()) : null;
}
const json = async p => { const b = await read(p); return b ? JSON.parse(b) : null; };

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  const b = req.body && typeof req.body === "object" ? req.body : {};
  const pw = typeof b.password === "string" ? b.password.slice(0, 200) : "";
  try {
    const admin = await json("admin.json");
    if (b.action === "status") return res.json({ ready: !!admin });
    if (b.action === "setup") {
      if (admin) return res.status(409).json({ error: "exists" });
      if (pw.length < 8) return res.status(400).json({ error: "short" });
      const salt = crypto.randomBytes(16).toString("hex");
      // No overwrite: only the first password ever set is kept.
      await put("admin.json", JSON.stringify({ salt, hash: hash(pw, salt).toString("hex") }), { access: "private", contentType: "application/json", allowOverwrite: false });
      return res.json({ ok: true });
    }
    if (!admin || !crypto.timingSafeEqual(hash(pw, admin.salt), Buffer.from(admin.hash, "hex"))) {
      await new Promise(r => setTimeout(r, 700)); return res.status(401).json({ error: "password" });
    }
    if (b.action === "load") {
      const blobs = []; let cursor;
      do { const p = await list({ prefix: "answers/", cursor, limit: 1000 }); blobs.push(...p.blobs); cursor = p.hasMore ? p.cursor : undefined; } while (cursor);
      const answers = (await Promise.all(blobs.map(x => json(x.pathname)))).filter(Boolean);
      const { people, hotel } = await config();
      return res.json({ people, hotel, answers, rooms: (await json("rooms.json")) || {}, register: (await json("register.json")) || {} });
    }
    if (b.action === "rooms") {
      const rooms = {};
      for (const [k, v] of Object.entries(b.rooms || {}).slice(0, 200)) if (Number.isInteger(v) && v > 0 && v < 100) rooms[k.slice(0, 80)] = v;
      await put("rooms.json", JSON.stringify(rooms), { access: "private", contentType: "application/json", allowOverwrite: true });
      return res.json({ ok: true });
    }
    if (b.action === "photo" && /^passports\/[a-z0-9-]*\/[a-z0-9-]+\.jpg$/.test(b.path || "")) {
      const buf = await read(b.path); if (!buf) return res.status(404).end();
      res.setHeader("Content-Type", "image/jpeg"); return res.send(buf);
    }
    res.status(400).json({ error: "action" });
  } catch (e) { console.error(e.name); res.status(500).json({ error: "storage" }); }
};
