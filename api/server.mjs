import http from "node:http";

const port = Number(process.env.PORT || 8787);
const apiKey = process.env.OPENAI_API_KEY;
const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173").split(",").map((value) => value.trim()).filter(Boolean);
const maxBodyBytes = 18 * 1024 * 1024;
const maxImageBytes = 3 * 1024 * 1024;
const requestWindowMs = 60_000;
const requestLimit = 12;
const requestCounts = new Map();
const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const schema = { type: "object", additionalProperties: false, properties: {
  explanation: { type: "string" },
  changes: { type: "array", maxItems: 20, items: { type: "object", additionalProperties: false, properties: { target: { type: "string" }, value: { type: "number", minimum: 0, maximum: 1 } }, required: ["target", "value"] } }
}, required: ["explanation", "changes"] };
const system = `Anda adalah AI pengendali parameter untuk aplikasi Female Human Digital, satu model anatomi perempuan dewasa 3D. Terjemahkan instruksi menjadi morph target yang tersedia saja. Jawab bahasa Indonesia. Nilai 0..1 adalah intensitas, bukan ukuran fisik. Jangan mengubah identitas, usia, atau bagian yang tidak diminta. Foto adalah referensi visual, bukan sumber ukuran pasti; jangan mengarang pengukuran. Jika gambar tidak relevan atau instruksi tidak dapat dipetakan secara wajar, kembalikan changes kosong. Target yang diizinkan:
Face_JawWidth, Face_CheekVolume, Face_EyeArea, Face_LipVolume, Body_ShoulderWidth, Body_TorsoVolume, Body_ArmVolume, Body_LegVolume, Breast_Volume, Breast_Ptosis, Breast_AreolaSize, Breast_NippleProjection, Breast_NippleSize, Abdomen_Protrusion, Abdomen_Laxity, Abdomen_FoldDepth, Waist_Width, Hip_Width, Buttock_Projection, Skin_FineWrinkle, Skin_Laxity, Neck_Width, Neck_Length, Back_UpperVolume, Back_LumbarCurve, Limb_ArmLength, Limb_LegLength, Hand_Size, Foot_Size, Hair_Length, Hair_Volume, Intimate_PubicMound, Intimate_LabiaVolume, Intimate_ClitoralContour, Intimate_PerinealContour, Intimate_AnalContour.`;

function send(res, status, payload) {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end(JSON.stringify(payload));
}
function validateImage(image) {
  if (!image || typeof image !== "object" || typeof image.dataUrl !== "string") return "Format gambar referensi tidak valid.";
  const match = image.dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+=*)$/);
  if (!match || !allowedImageTypes.has(match[1])) return "Gambar harus berupa JPG, PNG, atau WebP yang valid.";
  if (Math.floor(match[2].length * 3 / 4) > maxImageBytes) return "Ukuran setiap gambar maksimal 3 MB.";
  if (typeof image.role !== "string" || image.role.length > 40) return "Label peran gambar tidak valid.";
  return null;
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) { res.setHeader("Access-Control-Allow-Origin", origin); res.setHeader("Vary", "Origin"); }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") { res.writeHead(204).end(); return; }
  if (req.method === "GET" && req.url === "/health") { send(res, 200, { ok: true, service: "female-human-digital-ai", model }); return; }
  if (req.method !== "POST" || req.url !== "/api/anatomy-command") { send(res, 404, { error: "Not found" }); return; }
  const clientIp = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown").toString().split(",")[0].trim();
  const now = Date.now();
  const record = requestCounts.get(clientIp);
  if (!record || now - record.startedAt >= requestWindowMs) requestCounts.set(clientIp, { startedAt: now, count: 1 });
  else if (record.count >= requestLimit) { send(res, 429, { error: "Batas permintaan tercapai. Coba lagi setelah satu menit." }); return; }
  else record.count += 1;
  if (requestCounts.size > 5000) for (const [ip, item] of requestCounts) if (now - item.startedAt >= requestWindowMs) requestCounts.delete(ip);
  if (!apiKey) { send(res, 503, { error: "OPENAI_API_KEY belum diatur pada backend." }); return; }
  const chunks = [];
  let bytes = 0;
  try {
    for await (const chunk of req) {
      bytes += chunk.length;
      if (bytes > maxBodyBytes) { send(res, 413, { error: "Ukuran total permintaan melebihi batas 18 MB." }); return; }
      chunks.push(chunk);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
    if (typeof body.instruction !== "string" || !body.instruction.trim() || body.instruction.length > 1600) { send(res, 400, { error: "Instruksi wajib diisi dan maksimal 1600 karakter." }); return; }
    const images = body.imageReferences ?? [];
    if (!Array.isArray(images) || images.length > 4) { send(res, 400, { error: "Maksimal 4 gambar referensi." }); return; }
    for (const image of images) { const error = validateImage(image); if (error) { send(res, 400, { error }); return; } }
    const userContent = [{ type: "input_text", text: `Preset usia aktif: ${String(body.agePreset || "tidak diketahui")}. Instruksi: ${body.instruction}. Analisis setiap gambar sesuai label perannya dan usulkan hanya target yang benar-benar relevan.` }];
    for (const image of images) {
      userContent.push({ type: "input_text", text: `Gambar referensi berlabel: ${image.role}.` });
      userContent.push({ type: "input_image", image_url: image.dataUrl, detail: "high" });
    }
    const upstream = await fetch("https://api.openai.com/v1/responses", { method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" }, body: JSON.stringify({
      model, input: [{ role: "system", content: system }, { role: "user", content: userContent }],
      text: { format: { type: "json_schema", name: "anatomy_changes", strict: true, schema } }
    }) });
    const data = await upstream.json();
    if (!upstream.ok) throw new Error(data.error?.message || `OpenAI API error ${upstream.status}`);
    const outputText = data.output?.flatMap((item) => item.content || []).find((item) => item.type === "output_text")?.text;
    if (!outputText) throw new Error("AI tidak mengembalikan hasil terstruktur.");
    send(res, 200, JSON.parse(outputText));
  } catch (error) {
    send(res, 502, { error: error.message || "Permintaan AI gagal." });
  }
});
server.listen(port, "0.0.0.0", () => process.stdout.write(`FHD AI backend listening on ${port}\\n`));
