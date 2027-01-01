import { ANATOMY_MODULES } from "../data/anatomy-modules.js";
import { MORPH_TARGETS } from "./morph-target-controller.js";

const allowed = new Map(Object.entries(MORPH_TARGETS).flatMap(([moduleId, names]) => names.map((name) => [name, moduleId])));
const endpoint = import.meta.env.VITE_AI_API_URL || "/api/anatomy-command";

export function mountAiAssistant({ store, viewer, onApplied = () => {} }) {
  const host = document.querySelector("#ai-assistant");
  if (!host) return;
  host.innerHTML = `
    <div class="ai-head"><div><span class="eyebrow">AI MODEL ASSISTANT</span><h2>Perintah AI untuk model 3D</h2><p>Jelaskan perubahan anatomi dengan bahasa sehari-hari. AI akan mengusulkan perubahan parameter pada model yang sama.</p></div><span class="ai-state" id="ai-state">Memeriksa koneksi</span></div>
    <label class="ai-label" for="ai-prompt">Instruksi perubahan</label>
    <textarea id="ai-prompt" rows="3" maxlength="1600" placeholder="Contoh: Buat kontur perut sedikit lebih menonjol dan tambahkan kelonggaran kulit secara halus."></textarea>
    <div class="ai-actions"><button id="ai-send" type="button">Analisis dengan AI</button><span>Bagian yang terkunci tetap dilindungi.</span></div>
    <div id="ai-result" class="ai-result" aria-live="polite">Backend AI perlu dijalankan dan diberi API key di server.</div>`;
  const state = host.querySelector("#ai-state");
  const result = host.querySelector("#ai-result");
  const send = host.querySelector("#ai-send");
  const prompt = host.querySelector("#ai-prompt");
  state.textContent = import.meta.env.VITE_AI_API_URL ? "Endpoint dikonfigurasi" : "Backend diperlukan";
  send.addEventListener("click", async () => {
    const instruction = prompt.value.trim();
    if (!instruction) { result.textContent = "Tulis instruksi perubahan terlebih dahulu."; return; }
    send.disabled = true;
    send.textContent = "AI sedang menganalisis…";
    result.textContent = "Mengirim instruksi ke backend AI…";
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ instruction, agePreset: store.getState().activeAgePreset }) });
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
        store.setParameter(moduleId, change.target, value);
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
