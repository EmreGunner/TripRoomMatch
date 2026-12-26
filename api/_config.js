const { get } = require("@vercel/blob");
let saved, at = 0;
// people.json in the private Blob store: { code, hotel, people: { "Full Name": 1 or 0 } }
// 1 = passport already received, 0 = still needed. Kept out of the code on purpose.
module.exports = async () => {
  if (!saved || Date.now() - at > 30000) {
    const r = await get("people.json", { access: "private", useCache: false });
    if (!r || !r.stream) throw new Error("people.json is missing");
    const c = await new Response(r.stream).json();
    if (!c.code || !c.people) throw new Error("people.json is incomplete");
    saved = { ...c, code: String(c.code).toLowerCase() }; at = Date.now();
  }
  return saved;
};
