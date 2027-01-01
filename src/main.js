import { ANATOMY_MODULES, AGE_PRESETS } from "./data/anatomy-modules.js";
import { AnatomyStore } from "./engine/anatomy-store.js";
import { HumanViewer } from "./engine/viewer.js";
import { MORPH_TARGETS } from "./engine/morph-target-controller.js";
import "./styles.css";

const app = document.querySelector("#app");
const store = new AnatomyStore();

app.innerHTML = `
  <header class="topbar">
    <div class="brand-mark">FHD</div>
    <div class="brand-copy"><strong>Female Human Digital</strong><span>3D Anatomy Workspace</span></div>
    <div class="top-status"><i></i> Single-model project</div>
  </header>
  <main class="workspace">
    <aside class="sidebar">
      <div class="section-heading"><span>WORKSPACE</span><span class="muted">v0.1</span></div>
      <label class="field-label" for="age-preset">Age preset</label>
      <select id="age-preset">${AGE_PRESETS.map((age) => `<option value="${age}">${age} tahun</option>`).join("")}</select>
      <div class="section-heading module-heading"><span>ANATOMY MODULES</span><span class="muted">14</span></div>
      <nav id="module-list" class="module-list"></nav>
      <div class="sidebar-actions">
        <button id="reset-age" class="secondary">Reset age</button>
        <button id="reset-all" class="danger-quiet">Reset all</button>
      </div>
    </aside>
    <section class="main-panel">
      <div class="viewer-toolbar">
        <div><strong id="active-title">Identity & Base Characteristics</strong><span id="viewer-subtitle">3D preview · loading default model</span></div>
        <div class="view-actions">
          <button data-view="front">Front</button><button data-view="back">Back</button><button data-view="left">Left</button><button data-view="right">Right</button><button id="reset-camera" aria-label="Reset camera">Reset view</button>
        </div>
      </div>
      <div id="viewer" class="viewer">
        <div class="viewer-empty" id="viewer-empty"><div class="model-symbol">FHD</div><strong>Memuat model 3D bawaan…</strong><p>Jika model bawaan tidak tersedia, Anda dapat memilih file GLB/GLTF.</p><label class="upload-button" for="model-file">Pilih model 3D</label><input id="model-file" type="file" accept=".glb,.gltf" /></div>
        <div class="viewer-hint">Drag untuk rotasi · Scroll untuk zoom · Geser dua jari untuk pan</div>
      </div>
      <div class="status-line" id="viewer-status">Menunggu aset model 3D. Viewer dan kontrol kamera siap.</div>
      <section class="editor-panel">
        <div class="editor-title"><div><span class="eyebrow">ANATOMY EDITOR</span><h2 id="editor-heading">Identity & Base Characteristics</h2></div><span class="prototype-tag">Control foundation</span></div>
        <div class="editor-controls">
          <label class="toggle-row"><input type="checkbox" id="lock-module" /> Lock section</label>
          <label class="toggle-row"><input type="checkbox" id="manual-override" /> Manual override</label>
          <button id="reset-section" class="secondary">Reset section</button>
        </div>
        <div id="morph-controls" class="morph-controls"></div><div id="surface-controls" class="surface-controls"></div><p class="editor-note" id="editor-note">Parameter anatomi akan dihubungkan ke morph target, rig, dan material setelah aset produksi tersedia.</p>
      </section>

      <section class="ai-panel" aria-labelledby="ai-heading">
        <div class="editor-title"><div><span class="eyebrow">AI ASSISTANT</span><h2 id="ai-heading">Perintah anatomi dengan AI</h2></div><span class="prototype-tag">OpenAI API</span></div>
        <label class="ai-label" for="ai-endpoint">Alamat backend AI</label>
        <input id="ai-endpoint" class="ai-text-input" type="url" inputmode="url" placeholder="https://nama-layanan.onrender.com" autocomplete="url">
        <p class="ai-help">Masukkan alamat backend setelah layanan Node.js berhasil di-deploy. Jangan masukkan API key di sini.</p>
        <label class="ai-label" for="ai-instruction">Instruksi</label>
        <textarea id="ai-instruction" class="ai-textarea" rows="4" maxlength="1600" placeholder="Contoh: Jelaskan perubahan proporsi torso yang saya minta."></textarea>
        <label class="ai-label" for="ai-images">Gambar referensi (maksimal 4, JPG/PNG/WebP, 3 MB per gambar)</label>
        <input id="ai-images" class="ai-file-input" type="file" accept="image/jpeg,image/png,image/webp" multiple>
        <div class="ai-actions"><button id="ai-submit" class="ai-submit">Kirim ke AI</button><span id="ai-status" role="status" aria-live="polite">Backend belum dikonfigurasi.</span></div>
        <div id="ai-result" class="ai-result" aria-live="polite"></div>
      </section>
    </section>
  </main>
  <footer>Female Human Digital · Development foundation · Production anatomy asset pending</footer>
`;

const defaultSurfaceProfile = {
  skinColor: "#c58f70", skinRoughness: 0.78,
  hairColor: "#30251f", hairRoughness: 0.62, hairVisible: true,
  vellusHairVisible: true, terminalHairVisible: true,
  vellusHairDensity: 1, terminalHairDensity: 1,
  vellusHairThickness: 0, terminalHairThickness: 0,
  vellusHairLength: 0, terminalHairLength: 0
};
const surfaceProfile = { ...defaultSurfaceProfile };

const viewerHost = document.querySelector("#viewer");
const viewer = new HumanViewer(viewerHost, (message) => {
  document.querySelector("#viewer-status").textContent = message;
});

function applyParameter(name, value) {
  if (name === "LeftFingerCurl") return viewer.setFingerCurl("Left", value) === 6;
  if (name === "RightFingerCurl") return viewer.setFingerCurl("Right", value) === 6;
  if (name.endsWith("_Curl")) return viewer.setDigitCurl(name.slice(0, -5), value);
  return viewer.setMorphTarget(name, value);
}

const defaultModelUrl = import.meta.env.BASE_URL + "assets/fhd_base_mesh_prototype.glb";
viewer.loadUrl(defaultModelUrl).then((loaded) => {
  if (!loaded) return;
  viewer.setSurfaceProfile(surfaceProfile);
  const state = store.getState();
  for (const module of ANATOMY_MODULES) {
    for (const [name, value] of Object.entries(state.modules[module.id].parameters)) applyParameter(name, value);
  }
  document.querySelector("#viewer-subtitle").textContent = "3D preview · prototype model loaded";
});

const moduleList = document.querySelector("#module-list");
function renderModules(state) {
  moduleList.innerHTML = ANATOMY_MODULES.map((module) => {
    const active = module.id === state.selectedModule;
    const locked = state.modules[module.id].locked;
    return `<button class="module-item ${active ? "active" : ""}" data-module="${module.id}"><span>${module.name}</span>${locked ? '<small>LOCK</small>' : ""}</button>`;
  }).join("");
  const selected = ANATOMY_MODULES.find((module) => module.id === state.selectedModule);
  document.querySelector("#active-title").textContent = selected.name;
  document.querySelector("#editor-heading").textContent = selected.name;
  document.querySelector("#lock-module").checked = state.modules[selected.id].locked;
  document.querySelector("#manual-override").checked = state.modules[selected.id].manualOverride;
  document.querySelector("#age-preset").value = state.activeAgePreset;
  // Reapply all stored values so presets, resets and loaded models stay synchronized.
  for (const module of ANATOMY_MODULES) {
    for (const [name, value] of Object.entries(state.modules[module.id].parameters)) applyParameter(name, value);
  }
  const surfaceControls = document.querySelector("#surface-controls");
  if (selected.id === "identity") {
    surfaceControls.innerHTML = `
      <div class="surface-heading">SKIN MATERIAL</div>
      <label class="surface-control">Skin tone <input type="color" data-surface="skinColor" value="${surfaceProfile.skinColor}" ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}></label>
      <label class="surface-control">Skin roughness <input type="range" min="0.35" max="1" step="0.01" data-surface="skinRoughness" value="${surfaceProfile.skinRoughness}" ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}><output>${Math.round(surfaceProfile.skinRoughness * 100)}%</output></label>
      <p class="surface-note">Warna diterapkan pada mesh/material yang namanya dikenali sebagai permukaan kulit. Tekstur warna asli tetap dipengaruhi peta tekstur GLB.</p>`;
  } else if (selected.id === "hair") {
    surfaceControls.innerHTML = `
      <div class="surface-heading">HAIR MATERIAL</div>
      <label class="surface-control">Hair color <input type="color" data-surface="hairColor" value="${surfaceProfile.hairColor}" ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}></label>
      <label class="surface-control">Hair roughness <input type="range" min="0.2" max="1" step="0.01" data-surface="hairRoughness" value="${surfaceProfile.hairRoughness}" ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}><output>${Math.round(surfaceProfile.hairRoughness * 100)}%</output></label>
      <label class="toggle-row"><input type="checkbox" data-surface="hairVisible" ${surfaceProfile.hairVisible ? "checked" : ""} ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}> Scalp hair</label>
      <label class="toggle-row"><input type="checkbox" data-surface="vellusHairVisible" ${surfaceProfile.vellusHairVisible ? "checked" : ""} ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}> Vellus body hair</label>
      <label class="toggle-row"><input type="checkbox" data-surface="terminalHairVisible" ${surfaceProfile.terminalHairVisible ? "checked" : ""} ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}> Terminal body hair</label>
      <label class="morph-control"><span>Vellus hair density</span><input type="range" min="0" max="1" step="0.01" data-surface="vellusHairDensity" value="${surfaceProfile.vellusHairDensity}" ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}><output>${surfaceProfile.vellusHairDensity < 0.34 ? "Low" : surfaceProfile.vellusHairDensity < 0.67 ? "Medium" : "High"}</output></label>
      <label class="morph-control"><span>Terminal hair density</span><input type="range" min="0" max="1" step="0.01" data-surface="terminalHairDensity" value="${surfaceProfile.terminalHairDensity}" ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}><output>${surfaceProfile.terminalHairDensity < 0.34 ? "Low" : surfaceProfile.terminalHairDensity < 0.67 ? "Medium" : "High"}</output></label>
      <label class="morph-control"><span>Vellus hair thickness</span><input type="range" min="0" max="1" step="0.01" data-surface="vellusHairThickness" value="${surfaceProfile.vellusHairThickness}" ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}><output>${surfaceProfile.vellusHairThickness < 0.5 ? "Fine" : "Thick"}</output></label>
      <label class="morph-control"><span>Terminal hair thickness</span><input type="range" min="0" max="1" step="0.01" data-surface="terminalHairThickness" value="${surfaceProfile.terminalHairThickness}" ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}><output>${surfaceProfile.terminalHairThickness < 0.5 ? "Fine" : "Thick"}</output></label>
      <label class="morph-control"><span>Vellus hair length</span><input type="range" min="0" max="1" step="0.01" data-surface="vellusHairLength" value="${surfaceProfile.vellusHairLength}" ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}><output>${surfaceProfile.vellusHairLength < 0.5 ? "Short" : "Long"}</output></label>
      <label class="morph-control"><span>Terminal hair length</span><input type="range" min="0" max="1" step="0.01" data-surface="terminalHairLength" value="${surfaceProfile.terminalHairLength}" ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}><output>${surfaceProfile.terminalHairLength < 0.5 ? "Short" : "Long"}</output></label>
      <p class="surface-note">Density Low/Medium/High, thickness Fine/Thick, dan length Short/Long memilih geometri yang sudah dibuat.</p>`;
  } else {
    surfaceControls.innerHTML = "";
  }
  const controls = document.querySelector("#morph-controls");
  const targets = MORPH_TARGETS[selected.id] ?? [];
  const morphMarkup = targets.length ? targets.map((name) => {
    const value = state.modules[selected.id].parameters[name] ?? 0;
    return `<label class="morph-control"><span>${name.replaceAll("_", " ")}</span><input type="range" min="0" max="1" step="0.01" value="${value}" data-morph="${name}" ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}><output>${Math.round(value * 100)}%</output></label>`;
  }).join("") : `<p class="editor-note">Belum ada morph target yang ditetapkan untuk modul ini.</p>`;
  const digitControls = [
    { bone: "LeftThumb", label: "Left thumb" },
    { bone: "LeftFinger_1", label: "Left finger 1" },
    { bone: "LeftFinger_2", label: "Left finger 2" },
    { bone: "LeftFinger_3", label: "Left finger 3" },
    { bone: "LeftFinger_4", label: "Left finger 4" },
    { bone: "LeftFinger_5", label: "Left finger 5" },
    { bone: "RightThumb", label: "Right thumb" },
    { bone: "RightFinger_1", label: "Right finger 1" },
    { bone: "RightFinger_2", label: "Right finger 2" },
    { bone: "RightFinger_3", label: "Right finger 3" },
    { bone: "RightFinger_4", label: "Right finger 4" },
    { bone: "RightFinger_5", label: "Right finger 5" }
  ];
  const toeControls = [
    { bone: "LeftToe_1", label: "Left big toe" },
    { bone: "LeftToe_2", label: "Left toe 2" },
    { bone: "LeftToe_3", label: "Left toe 3" },
    { bone: "LeftToe_4", label: "Left toe 4" },
    { bone: "LeftToe_5", label: "Left little toe" },
    { bone: "RightToe_1", label: "Right big toe" },
    { bone: "RightToe_2", label: "Right toe 2" },
    { bone: "RightToe_3", label: "Right toe 3" },
    { bone: "RightToe_4", label: "Right toe 4" },
    { bone: "RightToe_5", label: "Right little toe" }
  ];
  const renderRigControls = (items, moduleId) => items.map(({ bone, label }) => {
    const name = bone + "_Curl";
    const value = state.modules[moduleId].parameters[name] ?? 0;
    return `<label class="morph-control"><span>${label} curl</span><input type="range" min="0" max="1" step="0.01" value="${value}" data-rig="${name}" ${state.modules[moduleId].locked && !state.modules[moduleId].manualOverride ? "disabled" : ""}><output>${Math.round(value * 100)}%</output></label>`;
  }).join("");
  const rigMarkup = selected.id === "hands" ? renderRigControls(digitControls, "hands")
    : selected.id === "feet" ? renderRigControls(toeControls, "feet") : "";
  controls.innerHTML = morphMarkup + rigMarkup;
  document.querySelector("#editor-note").textContent = state.modules[selected.id].locked
    ? "Bagian terkunci. Aktifkan Manual Override untuk mengizinkan perubahan manual."
    : "Slider akan mengubah model hanya jika GLB yang dimuat memiliki morph target dengan nama yang cocok.";
}

store.subscribe(renderModules);
renderModules(store.getState());

moduleList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-module]");
  if (button) store.selectModule(button.dataset.module);
});

document.querySelector("#age-preset").addEventListener("change", (event) => store.setAgePreset(event.target.value));
document.querySelector("#lock-module").addEventListener("change", (event) => store.setLocked(store.getState().selectedModule, event.target.checked));
document.querySelector("#manual-override").addEventListener("change", (event) => store.setManualOverride(store.getState().selectedModule, event.target.checked));
document.querySelector("#surface-controls").addEventListener("input", (event) => {
  const input = event.target.closest("[data-surface]");
  if (!input) return;
  const state = store.getState();
  const active = state.modules[state.selectedModule];
  if (active.locked && !active.manualOverride) return;
  const key = input.dataset.surface;
  surfaceProfile[key] = input.type === "checkbox" ? input.checked : input.type === "range" ? Number(input.value) : input.value;
  viewer.setSurfaceProfile(surfaceProfile);
  const output = input.parentElement.querySelector("output");
  if (output) {
    const numericValue = Number(input.value);
    output.textContent = key.toLowerCase().includes("density")
      ? numericValue < 0.34 ? "Low" : numericValue < 0.67 ? "Medium" : "High"
      : key.toLowerCase().includes("thickness")
        ? numericValue < 0.5 ? "Fine" : "Thick"
        : key.toLowerCase().includes("length")
          ? numericValue < 0.5 ? "Short" : "Long"
          : `${Math.round(numericValue * 100)}%`;
  }
});
document.querySelector("#surface-controls").addEventListener("change", (event) => {
  const input = event.target.closest("[data-surface]");
  if (!input) return;
  const state = store.getState();
  const active = state.modules[state.selectedModule];
  if (active.locked && !active.manualOverride) return;
  surfaceProfile[input.dataset.surface] = input.type === "checkbox" ? input.checked : input.type === "range" ? Number(input.value) : input.value;
  const counts = viewer.setSurfaceProfile(surfaceProfile);
  document.querySelector("#viewer-status").textContent = `Material diterapkan. Mesh kulit dikenali: ${counts.skinMeshes}; mesh rambut dikenali: ${counts.hairMeshes}.`;
});
document.querySelector("#morph-controls").addEventListener("input", (event) => {
  const rigInput = event.target.closest("[data-rig]");
  if (rigInput) {
    const boneName = rigInput.dataset.rig.replace(/_Curl$/, "");
    const applied = viewer.setDigitCurl(boneName, Number(rigInput.value));
    const output = rigInput.parentElement.querySelector("output");
    if (output) output.textContent = `${Math.round(Number(rigInput.value) * 100)}%`;
    if (!applied) document.querySelector("#viewer-status").textContent = `Tulang ${boneName} belum tersedia pada GLB.`;
    return;
  }
  const input = event.target.closest("[data-morph]");
  if (!input) return;
  const moduleId = store.getState().selectedModule;
  const value = Number(input.value);
  const appliedToModel = viewer.setMorphTarget(input.dataset.morph, value);
  const output = input.parentElement.querySelector("output");
  if (output) output.textContent = `${Math.round(value * 100)}%`;
  if (!appliedToModel) document.querySelector("#viewer-status").textContent = `Morph target ${input.dataset.morph} belum ditemukan pada GLB yang dimuat.`;
});
document.querySelector("#morph-controls").addEventListener("change", (event) => {
  const rigInput = event.target.closest("[data-rig]");
  if (rigInput) {
    const moduleId = rigInput.dataset.rig.includes("Toe") ? "feet" : "hands";
    store.setParameter(moduleId, rigInput.dataset.rig, Number(rigInput.value));
    return;
  }
  const input = event.target.closest("[data-morph]");
  if (!input) return;
  store.setParameter(store.getState().selectedModule, input.dataset.morph, Number(input.value));
});
document.querySelector("#reset-section").addEventListener("click", () => {
  const state = store.getState();
  const moduleId = state.selectedModule;
  for (const name of (MORPH_TARGETS[moduleId] ?? [])) viewer.setMorphTarget(name, 0);
  if (moduleId === "identity") {
    surfaceProfile.skinColor = defaultSurfaceProfile.skinColor;
    surfaceProfile.skinRoughness = defaultSurfaceProfile.skinRoughness;
  }
  if (moduleId === "hair") {
    surfaceProfile.hairColor = defaultSurfaceProfile.hairColor;
    surfaceProfile.hairRoughness = defaultSurfaceProfile.hairRoughness;
    surfaceProfile.hairVisible = defaultSurfaceProfile.hairVisible;
    surfaceProfile.vellusHairVisible = defaultSurfaceProfile.vellusHairVisible;
    surfaceProfile.terminalHairVisible = defaultSurfaceProfile.terminalHairVisible;
    surfaceProfile.vellusHairDensity = defaultSurfaceProfile.vellusHairDensity;
    surfaceProfile.terminalHairDensity = defaultSurfaceProfile.terminalHairDensity;
    surfaceProfile.vellusHairThickness = defaultSurfaceProfile.vellusHairThickness;
    surfaceProfile.terminalHairThickness = defaultSurfaceProfile.terminalHairThickness;
    surfaceProfile.vellusHairLength = defaultSurfaceProfile.vellusHairLength;
    surfaceProfile.terminalHairLength = defaultSurfaceProfile.terminalHairLength;
  }
  viewer.setSurfaceProfile(surfaceProfile);
  store.resetModule(moduleId);
});
document.querySelector("#reset-age").addEventListener("click", () => store.resetAge());
document.querySelector("#reset-all").addEventListener("click", () => {
  Object.assign(surfaceProfile, defaultSurfaceProfile);
  viewer.setSurfaceProfile(surfaceProfile);
  store.resetAll();
});
document.querySelector("#reset-camera").addEventListener("click", () => viewer.resetCamera());
document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => viewer.setView(button.dataset.view)));
document.querySelector("#model-file").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (file) {
    await viewer.loadFile(file);
    viewer.setSurfaceProfile(surfaceProfile);
    const state = store.getState();
    for (const module of ANATOMY_MODULES) {
      for (const [name, value] of Object.entries(state.modules[module.id].parameters)) applyParameter(name, value);
    }
  }
});


// AI assistant: the endpoint URL is public configuration, never an API secret.
const aiEndpointInput = document.querySelector("#ai-endpoint");
const aiInstructionInput = document.querySelector("#ai-instruction");
const aiImagesInput = document.querySelector("#ai-images");
const aiSubmitButton = document.querySelector("#ai-submit");
const aiStatus = document.querySelector("#ai-status");
const aiResult = document.querySelector("#ai-result");
try {
  aiEndpointInput.value = localStorage.getItem("fhd-ai-endpoint") || "";
} catch {
  aiEndpointInput.value = "";
}
aiEndpointInput.addEventListener("change", () => {
  const value = aiEndpointInput.value.trim().replace(/\\/+$/, "");
  aiEndpointInput.value = value;
  try { localStorage.setItem("fhd-ai-endpoint", value); } catch { /* storage is optional */ }
});

function readImageAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Gagal membaca salah satu gambar."));
    reader.readAsDataURL(file);
  });
}

aiSubmitButton.addEventListener("click", async () => {
  const endpoint = aiEndpointInput.value.trim().replace(/\\/+$/, "");
  const instruction = aiInstructionInput.value.trim();
  const files = Array.from(aiImagesInput.files || []);
  aiResult.textContent = "";
  if (!endpoint) {
    aiStatus.textContent = "Masukkan alamat backend AI terlebih dahulu.";
    aiEndpointInput.focus();
    return;
  }
  try {
    const parsedUrl = new URL(endpoint);
    if (parsedUrl.protocol !== "https:" && parsedUrl.hostname !== "localhost") {
      throw new Error("Alamat backend harus menggunakan HTTPS.");
    }
  } catch (error) {
    aiStatus.textContent = error.message || "Alamat backend tidak valid.";
    return;
  }
  if (!instruction) {
    aiStatus.textContent = "Tulis instruksi terlebih dahulu.";
    aiInstructionInput.focus();
    return;
  }
  if (files.length > 4) {
    aiStatus.textContent = "Pilih maksimal 4 gambar.";
    return;
  }
  const validFiles = files.every(file =>
    ["image/jpeg", "image/png", "image/webp"].includes(file.type) &&
    file.size <= 3 * 1024 * 1024
  );
  if (!validFiles) {
    aiStatus.textContent = "Gunakan JPG, PNG, atau WebP maksimal 3 MB per gambar.";
    return;
  }

  aiSubmitButton.disabled = true;
  aiStatus.textContent = "Mengirim instruksi ke AI…";
  try {
    const images = await Promise.all(files.map(readImageAsDataUrl));
    const response = await fetch(endpoint + "/api/anatomy-command", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ instruction, images }),
      signal: AbortSignal.timeout(90000)
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || `Backend merespons ${response.status}.`);
    const changes = Array.isArray(payload.changes) ? payload.changes : [];
    let applied = 0;
    let skipped = 0;
    const unavailable = [];
    for (const change of changes) {
      const moduleEntry = Object.entries(MORPH_TARGETS).find(([, targets]) => targets.includes(change.target));
      if (!moduleEntry || !Number.isFinite(change.value)) { skipped += 1; continue; }
      const [moduleId] = moduleEntry;
      const current = store.getState().modules[moduleId];
      if (current.locked && !current.manualOverride) { skipped += 1; continue; }
      const value = Math.max(0, Math.min(1, Number(change.value)));
      if (!store.setParameter(moduleId, change.target, value)) { skipped += 1; continue; }
      if (viewer.setMorphTarget(change.target, value)) applied += 1;
      else { unavailable.push(change.target); skipped += 1; }
    }
    aiResult.textContent = [
      payload.explanation || "AI selesai memproses instruksi.",
      `Perubahan diterapkan pada model: ${applied}.`,
      skipped ? `Dilewati: ${skipped} (bagian terkunci atau target tidak tersedia).` : "",
      unavailable.length ? `Morph target tidak ada pada model: ${unavailable.join(", ")}.` : ""
    ].filter(Boolean).join("\\n");
    aiStatus.textContent = "Permintaan AI selesai.";
  } catch (error) {
    aiStatus.textContent = error.name === "TimeoutError"
      ? "Permintaan melewati batas waktu. Coba lagi."
      : error.message || "Tidak dapat menghubungi backend AI.";
  } finally {
    aiSubmitButton.disabled = false;
  }
});
