import http from "node:http";

const port = Number(process.env.PORT || 8787);
const apiKey = process.env.OPENAI_API_KEY;
const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173").split(",").map((value) => value.trim());
const schema = { type: "object", additionalProperties: false, properties: {
  explanation: { type: "string" },
  changes: { type: "array", maxItems: 20, items: { type: "object", additionalProperties: false, properties: { target: { type: "string" }, value: { type: "number", minimum: 0, maximum: 1 } }, required: ["target", "value"] } }
}, required: ["explanation", "changes"] };
const system = `Anda adalah AI pengendali parameter untuk aplikasi Female Human Digital, satu model anatomi perempuan dewasa 3D. Terjemahkan instruksi menjadi morph target yang tersedia saja. Jawab bahasa Indonesia. Nilai 0..1 adalah intensitas, bukan ukuran fisik. Jangan mengubah identitas, usia, atau bagian yang tidak diminta. Jika instruksi tidak dapat dipetakan secara wajar, kembalikan changes kosong. Target yang diizinkan:
Face_JawWidth, Face_CheekVolume, Face_EyeArea, Face_LipVolume, Body_ShoulderWidth, Body_TorsoVolume, Body_ArmVolume, Body_LegVolume, Breast_Volume, Breast_Ptosis, Breast_AreolaSize, Breast_NippleProjection, Breast_NippleSize, Abdomen_Protrusion, Abdomen_Laxity, Abdomen_FoldDepth, Waist_Width, Hip_Width, Buttock_Projection, Skin_FineWrinkle, Skin_Laxity, Neck_Width, Neck_Length, Back_UpperVolume, Back_LumbarCurve, Limb_ArmLength, Limb_LegLength, Hand_Size, Foot_Size, Hair_Length, Hair_Volume, Intimate_PubicMound, Intimate_LabiaVolume, Intimate_ClitoralContour, Intimate_PerinealContour, Intimate_AnalContour.`;
const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) { res.setHeader("Access-Control-Allow-Origin", origin); res.setHeader("Vary", "Origin"); }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") { res.writeHead(204).end(); return; }
  if (req.method !== "POST" || req.url !== "/api/anatomy-command") { res.writeHead(404, { "Content-Type": "application/json" }).end(JSON.stringify({ error: "Not found" })); return; }
  if (!apiKey) { res.writeHead(503, { "Content-Type": "application/json" }).end(JSON.stringify({ error: "OPENAI_API_KEY belum diatur pada backend." })); return; }
  let raw = "";
  for await (const chunk of req) { raw += chunk; if (raw.length > 18 * 1024 * 1024) { res.writeHead(413, { "Content-Type": "application/json" }).end(JSON.stringify({ error: "Ukuran total permintaan melebihi batas 18 MB." })); return; } }
  try {
    const body = JSON.parse(raw || "{}");
    if (typeof body.instruction !== "string" || !body.instruction.trim() || body.instruction.length > 1600) { res.writeHead(400, { "Content-Type": "application/json" }).end(JSON.stringify({ error: "Instruksi wajib diisi dan maksimal 1600 karakter." })); return; }
    const upstream = await fetch("https://api.openai.com/v1/responses", { method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" }, body: JSON.stringify({
      model, input: [{ role: "system", content: system }, { role: "user", content: `Preset usia aktif: ${String(body.agePreset || "tidak diketahui")} tahun. Instruksi: ${body.instruction}` }],
      text: { format: { type: "json_schema", name: "anatomy_changes", strict: true, schema } }
    }) });
    const data = await upstream.json();
    if (!upstream.ok) throw new Error(data.error?.message || `OpenAI API error ${upstream.status}`);
    const outputText = data.output?.flatMap((item) => item.content || []).find((item) => item.type === "output_text")?.text;
    if (!outputText) throw new Error("AI tidak mengembalikan hasil terstruktur.");
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end(JSON.stringify(JSON.parse(outputText)));
  } catch (error) { res.writeHead(502, { "Content-Type": "application/json" }).end(JSON.stringify({ error: error.message || "Permintaan AI gagal." })); }
});
server.listen(port, "0.0.0.0", () => process.stdout.write(`FHD AI backend listening on ${port}\\n`));
