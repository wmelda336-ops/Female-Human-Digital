import { createServer } from "node:http";

const PORT = Number(process.env.PORT || 8787);
const MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";
const MAX_BODY_BYTES = 18 * 1024 * 1024;
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const ALLOWED_ORIGIN = process.env.CORS_ORIGIN || "https://wmelda336-ops.github.io";

const TARGETS = [
  "Face_JawWidth","Face_CheekVolume","Face_EyeArea","Face_LipVolume",
  "Body_ShoulderWidth","Body_TorsoVolume","Body_ArmVolume","Body_LegVolume",
  "Breast_Volume","Breast_Ptosis","Breast_AreolaSize","Breast_NippleProjection","Breast_NippleSize",
  "Abdomen_Protrusion","Abdomen_Laxity","Abdomen_FoldDepth","Waist_Width","Hip_Width","Buttock_Projection",
  "Skin_FineWrinkle","Skin_Laxity","Neck_Width","Neck_Length","Back_UpperVolume","Back_LumbarCurve",
  "Limb_ArmLength","Limb_LegLength","Hand_Size","Foot_Size","Hair_Length","Hair_Volume",
  "Intimate_PubicMound","Intimate_LabiaVolume","Intimate_ClitoralContour","Intimate_PerinealContour","Intimate_AnalContour"
];

const outputSchema = {
  type: "object",
  properties: {
    explanation: { type: "string" },
    changes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          target: { type: "string", enum: TARGETS },
          value: { type: "number", minimum: 0, maximum: 1 }
        },
        required: ["target", "value"],
        additionalProperties: false
      }
    }
  },
  required: ["explanation", "changes"],
  additionalProperties: false
};

const systemInstructions = `Anda adalah asisten Female Human Digital, aplikasi edukasi dan pemodelan anatomi manusia dewasa 3D.
Pahami instruksi pengguna dalam bahasa Indonesia. Analisis gambar referensi jika disediakan.
Kembalikan penjelasan dan parameter yang relevan saja. Jangan mengklaim perubahan sudah diterapkan.
Gunakan hanya target yang diizinkan dan nilai 0 sampai 1. Maksimal 20 perubahan.
Preset usia adalah ilustrasi, bukan prediksi medis atau aturan biologis.
Target yang diizinkan: ${TARGETS.join(", ")}.`;

const rateBuckets = new Map();
function rateLimit(key) {
  const now = Date.now();
  const entry = rateBuckets.get(key) || { start: now, count: 0 };
  if (now - entry.start > 60_000) { entry.start = now; entry.count = 0; }
  entry.count += 1;
  rateBuckets.set(key, entry);
  return entry.count <= 20;
}

function send(res, status, payload, origin = ALLOWED_ORIGIN) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  });
  res.end(JSON.stringify(payload));
}

async function readJson(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new Error("Request terlalu besar.");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

const server = createServer(async (req, res) => {
  const origin = req.headers.origin || "";
  if (origin && origin !== ALLOWED_ORIGIN) return send(res, 403, { error: "Origin tidak diizinkan." });
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    });
    return res.end();
  }

  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  if (req.method === "GET" && url.pathname === "/health") {
    return send(res, 200, { ok: true, service: "female-human-digital-ai", model: MODEL });
  }
  if (req.method !== "POST" || url.pathname !== "/api/anatomy-command") {
    return send(res, 404, { error: "Not found." });
  }
  if (!process.env.OPENAI_API_KEY) return send(res, 503, { error: "Backend belum dikonfigurasi." });

  const clientKey = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || "unknown";
  if (!rateLimit(clientKey)) return send(res, 429, { error: "Batas permintaan tercapai. Coba lagi sebentar." });

  try {
    const body = await readJson(req);
    const instruction = String(body.instruction || body.command || "").trim();
    if (!instruction || instruction.length > 1600) {
      return send(res, 400, { error: "Instruksi wajib diisi dan maksimal 1600 karakter." });
    }
    const images = Array.isArray(body.images) ? body.images : [];
    if (images.length > 4) return send(res, 400, { error: "Maksimal 4 gambar referensi." });

    const content = [{ type: "input_text", text: instruction }];
    for (const item of images) {
      const data = typeof item === "string" ? item : item.data || item.dataUrl;
      const match = typeof data === "string" && data.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/i);
      if (!match) return send(res, 400, { error: "Gambar harus berupa data URL JPG, PNG, atau WebP." });
      const bytes = Buffer.from(match[2], "base64");
      if (bytes.length > MAX_IMAGE_BYTES) return send(res, 400, { error: "Ukuran setiap gambar maksimal 3 MB." });
      content.push({ type: "input_image", image_url: data, detail: "high" });
    }

    const upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        instructions: systemInstructions,
        input: [{ role: "user", content }],
        text: { format: { type: "json_schema", name: "anatomy_changes", strict: true, schema: outputSchema } }
      }),
      signal: AbortSignal.timeout(60_000)
    });

    const result = await upstream.json();
    if (!upstream.ok) {
      console.error("OpenAI API error:", result.error?.message || upstream.status);
      return send(res, 502, { error: "Layanan AI gagal memproses permintaan." });
    }
    const outputText = result.output_text || result.output?.flatMap(x => x.content || []).find(x => x.type === "output_text")?.text;
    if (!outputText) return send(res, 502, { error: "Layanan AI tidak mengembalikan hasil." });
    const parsed = JSON.parse(outputText);
    const changes = (parsed.changes || []).filter(x => TARGETS.includes(x.target) && Number.isFinite(x.value))
      .slice(0, 20).map(x => ({ target: x.target, value: Math.max(0, Math.min(1, x.value)) }));
    return send(res, 200, { explanation: String(parsed.explanation || ""), changes });
  } catch (error) {
    const status = error instanceof SyntaxError ? 400 : 500;
    console.error("Request failed:", error.message);
    return send(res, status, { error: status === 400 ? "Format JSON permintaan tidak valid." : "Terjadi kesalahan pada backend." });
  }
});

server.listen(PORT, "0.0.0.0", () => console.log(`Female Human Digital AI API listening on ${PORT}`));
