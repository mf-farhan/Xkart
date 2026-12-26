// Public product feed for AI assistants and search engines.
// Reads only public product data (the same data the store shows). Cached for 5 minutes.
const SUPABASE_URL = "https://ggbwibolxhftolezgfxs.supabase.co";
const SUPABASE_KEY = "sb_publishable_dd8MM0xTWU_AErOvuUbYzw_dFeMKO2I";
const SITE = "https://xkart-weld.vercel.app";

module.exports = async (req, res) => {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/products?select=id,data`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
    });
    if (!r.ok) throw new Error("Catalogue unavailable");
    const rows = await r.json();
    const q = String((req.query && req.query.q) || "").toLowerCase().trim();
    const max = parseFloat((req.query && req.query.max) || "");
    let items = rows.map(row => {
      const p = row.data || {};
      const stock = p.stock == null ? null : Number(p.stock);
      return {
        id: row.id,
        name: p.name || "",
        category: p.category || "",
        price_inr: Number(p.price) || 0,
        mrp_inr: p.mrp ? Number(p.mrp) : null,
        in_stock: stock === null ? true : stock > 0,
        stock_left: stock,
        rating: p.rating ? Number(p.rating) : null,
        description: p.description || "",
        image: p.image || "",
        url: `${SITE}/?p=${encodeURIComponent(row.id)}`,
        currency: "INR"
      };
    });
    if (q) items = items.filter(i => (i.name + " " + i.category + " " + i.description).toLowerCase().includes(q));
    if (!isNaN(max)) items = items.filter(i => i.price_inr <= max);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cache-Control", "public, max-age=300, s-maxage=300");
    res.status(200).end(JSON.stringify({ store: "Xkart", store_url: SITE, count: items.length, products: items }, null, 2));
  } catch (e) {
    res.status(502).json({ error: "Catalogue temporarily unavailable" });
  }
};
