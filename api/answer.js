const { put } = require("@vercel/blob");
const config = require("./_config.js");
const clean = (v, n) => typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n) : "";

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const b = req.body && typeof req.body === "object" ? req.body : {};
  let CODE, PEOPLE;
  try { ({ code: CODE, people: PEOPLE } = await config()); } catch (e) { console.error(e.name); return res.status(500).json({ error: "storage" }); }
  if (clean(b.code, 40).toLowerCase() !== CODE) { await new Promise(r => setTimeout(r, 600)); return res.status(401).json({ error: "code" }); }
  // Entering the code returns the list of names.
  if (b.action === "enter") return res.setHeader("Cache-Control", "no-store").status(200).json({ people: PEOPLE });
  const name = clean(b.name, 80), phone = clean(b.phone, 25), passport = clean(b.passport, 20).toUpperCase();
  const mates = (Array.isArray(b.mates) ? b.mates : []).map(m => clean(m, 80)).filter(Boolean).slice(0, 2);
  const need = PEOPLE[name] !== 1;
  if (!name || phone.replace(/\D/g, "").length < 7) return res.status(400).json({ error: "missing" });
  let photo = null;
  if (need) {
    const buf = typeof b.photo === "string" ? Buffer.from(b.photo, "base64") : Buffer.alloc(0);
    // JPEG only: the page converts every photo before sending it.
    if (passport.length < 5 || buf.length < 1000 || buf[0] !== 0xff || buf[1] !== 0xd8) return res.status(400).json({ error: "passport" });
    photo = buf;
  }
  const at = new Date().toISOString();
  const id = name.normalize("NFD").replace(/[^A-Za-z0-9]+/g, "-").toLowerCase() + "/" + at.replace(/\D/g, "") + "-" + Math.random().toString(36).slice(2, 8);
  try {
    let photoPath = "";
    if (photo) { photoPath = `passports/${id}.jpg`; await put(photoPath, photo, { access: "private", contentType: "image/jpeg" }); }
    // Every answer is kept, so nobody can erase someone else's. The newest one counts.
    await put(`answers/${id}.json`, JSON.stringify({ name, mates, phone, passport, photo: photoPath, at }), { access: "private", contentType: "application/json" });
    res.status(200).json({ ok: true });
  } catch (e) { console.error(e.name); res.status(500).json({ error: "storage" }); }
};
