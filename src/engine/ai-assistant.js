import { ANATOMY_MODULES } from "../data/anatomy-modules.js";
import { MORPH_TARGETS } from "./morph-target-controller.js";

const allowed = new Map(Object.entries(MORPH_TARGETS).flatMap(([moduleId, names]) => names.map((name) => [name, moduleId])));
const endpoint = import.meta.env.VITE_AI_API_URL || "/api/anatomy-command";
const roles = ["Wajah", "Tubuh", "Pakaian", "Outfit", "Pose", "Referensi umum"];

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ role: file._fhdRole, name: file.name, dataUrl: reader.result });
    reader.onerror = () => reject(new Error(`Gagal membaca gambar ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export function mountAiAssistant({ store, viewer, onApplied = () => {} }) {
  const host = document.querySelector("#ai-assistant");
  if (!host) return;
  host.innerHTML = `
    <div class="ai-head"><div><span class="eyebrow">AI MODEL ASSISTANT</span><h2>Perintah AI untuk model 3D</h2><p>Berikan instruksi dan gambar referensi. AI akan menganalisisnya lalu mengusulkan perubahan pada model yang sama.</p></div><span class="ai-state" id="ai-state">Backend diperlukan</span></div>
    <label class="ai-label" for="ai-prompt">Instruksi perubahan</label>
    <textarea id="ai-prompt" rows="3" maxlength="1600" placeholder="Contoh: Gunakan referensi tubuh untuk proporsi, pertahankan wajah, dan sesuaikan pose."></textarea>
    <div class="ai-upload"><label class="ai-label" for="ai-images">Gambar referensi (maksimal 4 gambar, JPG/PNG/WebP)</label><input id="ai-images" type="file" accept="image/jpeg,image/png,image/webp" multiple><div id="ai-image-roles"></div><p>Gunakan foto yang Anda miliki atau berhak gunakan. Gambar dikirim ke backend AI saat Anda menekan Analisis.</p></div>
    <div class="ai-actions"><button id="ai-send" type="button">Analisis dengan AI</button><span>Bagian yang terkunci tetap dilindungi.</span></div>
    <div id="ai-result" class="ai-result" aria-live="polite">Backend AI perlu dijalankan dan diberi API key di server.</div>`;
  const state = host.querySelector("#ai-state");
  const result = host.querySelector("#ai-result");
  const send = host.querySelector("#ai-send");
  const prompt = host.querySelector("#ai-prompt");
  const imageInput = host.querySelector("#ai-images");
  const roleHost = host.querySelector("#ai-image-roles");
  const selectedRoles = new Map();
  state.textContent = import.meta.env.VITE_AI_API_URL ? "Endpoint dikonfigurasi" : "Backend diperlukan";
  imageInput.addEventListener("change", () => {
    const files = [...imageInput.files];
    if (files.length > 4) { result.textContent = "Pilih maksimal 4 gambar."; imageInput.value = ""; roleHost.innerHTML = ""; return; }
    roleHost.innerHTML = "";
    selectedRoles.clear();
    files.forEach((file, index) => {
      const id = `ai-role-${index}`;
      selectedRoles.set(index, roles[0]);
      const row = document.createElement("label");
      row.className = "ai-role-row";
      row.textContent = file.name;
      const select = document.createElement("select");
      select.id = id;
      roles.forEach((role) => { const option = document.createElement("option"); option.value = role; option.textContent = role; select.append(option); });
      select.addEventListener("change", () => selectedRoles.set(index, select.value));
      row.append(select);
      roleHost.append(row);
    });
  });
  send.addEventListener("click", async () => {
    const instruction = prompt.value.trim();
    const files = [...imageInput.files];
    if (!instruction) { result.textContent = "Tulis instruksi perubahan terlebih dahulu."; return; }
    if (files.length > 4 || files.some((file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 3 * 1024 * 1024)) {
      result.textContent = "Setiap gambar harus JPG, PNG, atau WebP dan maksimal 3 MB; pilih hingga 4 gambar."; return;
    }
    send.disabled = true;
    send.textContent = "AI sedang menganalisis…";
    result.textContent = "Mengirim instruksi dan referensi ke backend AI…";
    try {
      const imageReferences = await Promise.all(files.map(async (file, index) => {
        const loaded = await readImage(Object.assign(file, { _fhdRole: selectedRoles.get(index) || roles[0] }));
        return { role: loaded.role, name: loaded.name, dataUrl: loaded.dataUrl };
      }));
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ instruction, agePreset: store.getState().activeAgePreset, imageReferences }) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || `Server AI merespons ${response.status}`);
      if (!payload || !Array.isArray(payload.changes) || typeof payload.explanation !== "string") throw new Error("Format jawaban AI tidak valid.");
      const applied = [], blocked = [], unsupported = [];
      for (const change of payload.changes.slice(0, 20)) {
        if (!change || typeof change.target !== "string" || !Number.isFinite(change.value)) continue;
        const moduleId = allowed.get(change.target);
        if (!moduleId || !ANATOMY_MODULES.some((item) => item.id === moduleId)) { unsupported.push(change.target); continue; }
        const current = store.getState().modules[moduleId];
        if (current.locked && !current.manualOverride) { blocked.push(change.target); continue; }
        const value = Math.max(0, Math.min(1, change.value));
        const accepted = store.setParameter(moduleId, change.target, value);
        if (!accepted) { blocked.push(change.target); continue; }
        applied.push({ target: change.target, modelApplied: viewer.setMorphTarget(change.target, value) });
      }
      onApplied();
      result.textContent = [payload.explanation, applied.length ? `Diterapkan ke state: ${applied.length} parameter.` : "Tidak ada parameter yang dapat diterapkan.", applied.some((item) => !item.modelApplied) ? "Sebagian target belum tersedia pada GLB; state tersimpan tetapi bentuk 3D belum berubah." : "", blocked.length ? `Diblokir oleh Lock: ${blocked.join(", ")}.` : "", unsupported.length ? `Target tidak dikenal diabaikan: ${unsupported.join(", ")}.` : ""].filter(Boolean).join("\\n");
    } catch (error) {
      result.textContent = `Gagal menghubungi AI: ${error.message}. Pastikan backend aktif dan VITE_AI_API_URL diarahkan ke server tersebut.`;
    } finally {
      send.disabled = false;
      send.textContent = "Analisis dengan AI";
    }
  });
}
