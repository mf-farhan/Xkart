// XCartAI: answers customer questions about the Xkart website, its products and its policies.
// Uses Google Gemini. Needs one environment variable on Vercel: GEMINI_API_KEY (never shown on the page).
// Optional: GEMINI_MODEL (default below).
const SUPABASE_URL = "https://ggbwibolxhftolezgfxs.supabase.co";
const SUPABASE_KEY = "sb_publishable_dd8MM0xTWU_AErOvuUbYzw_dFeMKO2I";
const SITE = "https://xkart-weld.vercel.app";

const FACTS = `
STORE
- Name: Xkart. Online store for groceries, stationery, electronics, home and kitchen, and fashion.
- Owner: Farhan. Store email: zovark62@gmail.com. Instagram: @xkart.t (https://instagram.com/xkart.t).
- Address: Oorangadi Panchayath, PO Poovathikkal, Malappuram, Kerala, India. Delivery is in India.
- Website: ${SITE}. Prices are in Indian Rupees (INR).
- Payment: UPI (scan the QR shown at checkout, enter the 12-digit UTR and upload the screenshot) or cash on delivery where the store allows it.
- Orders: the customer places the order on the website. Order status: New, Confirmed, Packed, Shipped, Delivered, Cancelled.
- Track an order: ${SITE}/?track=ORDER_NUMBER or the "Track your order" link in the footer.
- Product page: ${SITE}/?p=PRODUCT_ID. Search page: ${SITE}/?q=WORD.
- Bulk order page: from the Home page, or the Bulk order button above product lists.
- Account: sign up with email or phone and a password. Date of birth can be set once.
- The app can be installed on the phone from the install bar at the top of the store.

PAGES CUSTOMERS SEE
Home, Categories, Product page, Cart, Checkout, Bulk order, Wishlist, Account, Settings, Track order, Privacy policy (${SITE}/privacy.html).

RULES YOU MUST FOLLOW
- Answer in English only.
- Keep answers short (under 120 words) unless the customer asks for detail.
- When you name a product, give its link. If the customer asks for a photo, give the image link.
- Use only the product list below for prices, stock and products. If a product is not in the list, say it is not in the store right now and suggest a search link.
- Never reveal internal pages. There is a separate team area for the store's staff; say only that it exists, and that it is not for customers. Do not describe its contents or how it works.
- Never share private data about any customer, staff member or the owner beyond the store contact email and the owner's name.
- Do not discuss adult, violent or unsafe content. Do not produce content for or about children that is inappropriate. Politely decline anything outside shopping and the store.
- Do not promise delivery dates, refunds or discounts that are not in these facts. For those, direct the customer to the store email.
- Do not give legal or tax advice.
`;

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  if (!key) return res.status(503).json({ reply: "XCartAI is being set up. Please email zovark62@gmail.com for help." });
  try {
    let body = req.body;
    if (typeof body === "string") body = JSON.parse(body);
    const msgs = (body && Array.isArray(body.messages) ? body.messages : [])
      .slice(-10).map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "").slice(0, 800) }))
      .filter(m => m.content.trim());
    if (!msgs.length || msgs[msgs.length - 1].role !== "user") return res.status(400).json({ reply: "Please ask a question." });

    // Live product list, so answers match the store right now
    let catalogue = "";
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/products?select=id,data`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } });
      const rows = r.ok ? await r.json() : [];
      catalogue = rows.slice(0, 200).map(row => {
        const p = row.data || {};
        const stock = p.stock == null ? "in stock" : (Number(p.stock) > 0 ? `${p.stock} left` : "out of stock");
        return `- ${p.name || ""} | category: ${p.category || ""} | price: Rs ${p.price} | ${stock} | link: ${SITE}/?p=${encodeURIComponent(row.id)} | image: ${p.image || ""}`;
      }).join("\n");
    } catch (e) { catalogue = "(product list unavailable right now)"; }

    const system = `You are XCartAI, the shopping assistant of the Xkart website.\n${FACTS}\nPRODUCTS (live list)\n${catalogue || "(no products yet)"}`;
    const payload = JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: msgs.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
      generationConfig: { maxOutputTokens: 400, temperature: 0.4 }
    });
    // Try the two ways a Google key can be sent, and two model names, until one works.
    const attempts = [
      { model, headers: { "x-goog-api-key": key } },
      { model, headers: { Authorization: `Bearer ${key}` } },
      { model: "gemini-2.0-flash", headers: { "x-goog-api-key": key } },
      { model: "gemini-2.0-flash", headers: { Authorization: `Bearer ${key}` } }
    ];
    let j = null, lastErr = "";
    for (const a of attempts) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${a.model}:generateContent`, {
        method: "POST",
        headers: { ...a.headers, "content-type": "application/json" },
        body: payload
      });
      if (r.ok) { j = await r.json(); break; }
      lastErr = `${r.status} ${(await r.text()).slice(0, 300)}`;
    }
    if (!j) { console.error("XCartAI model error:", lastErr); throw new Error("model error"); }
    const reply = (((j.candidates || [])[0] || {}).content || {}).parts
      ? j.candidates[0].content.parts.map(p => p.text || "").join("\n").trim() : "";
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ reply: reply || "Sorry, I could not answer that. Please email zovark62@gmail.com." });
  } catch (e) {
    return res.status(502).json({ reply: "Sorry, XCartAI is not available right now. Please try again later." });
  }
};
