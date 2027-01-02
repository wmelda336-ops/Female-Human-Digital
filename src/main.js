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
        <div class="editor-title"><div><span class="eyebrow">ANATOMY EDITOR</span><h2 id="editor-heading">Identity & Base Characteristics</h2></div><span class="prototype-tag">Morph & Surface Editor</span></div>
        <div class="editor-controls">
          <label class="toggle-row"><input type="checkbox" id="lock-module" /> Lock section</label>
          <label class="toggle-row"><input type="checkbox" id="manual-override" /> Manual override</label>
          <button id="reset-section" class="secondary">Reset section</button>
        </div>
        <div id="morph-controls" class="morph-controls"></div><div id="surface-controls" class="surface-controls"></div><p class="editor-note" id="editor-note">Kontrol yang tersedia diterapkan langsung ke morph target, rig, dan material pada model GLB. Target yang tidak tersedia akan ditampilkan pada status viewer.</p>
      </section>

    </section>
  </main>
  <footer>Female Human Digital · Development foundation · Production anatomy asset pending</footer>
`;

const SKIN_TONE_PRESETS = [
  { id: "ivory", label: "1. Putih gading", color: "#F3DCC4" },
  { id: "langsat", label: "2. Kuning langsat", color: "#EBC99F" },
  { id: "beige", label: "3. Beige", color: "#DDB58B" },
  { id: "golden", label: "4. Kuning keemasan", color: "#D5A06B" },
  { id: "sawo", label: "5. Sawo matang", color: "#B9794E" },
  { id: "caramel", label: "6. Cokelat karamel", color: "#A9653F" },
  { id: "dark", label: "7. Cokelat gelap", color: "#70452F" },
  { id: "deep", label: "8. Cokelat sangat gelap", color: "#43291F" }
];
const defaultSurfaceProfile = {
  skinTone: "ivory", skinColor: "#F3DCC4", skinRoughness: 0.78, skinDetail: 0.55,
  hairColor: "#30251f", hairRoughness: 0.62, hairVisible: true,
  vellusHairVisible: true, terminalHairVisible: true,
  vellusHairDensity: 1, terminalHairDensity: 1,
  vellusHairThickness: 0, terminalHairThickness: 0,
  vellusHairLength: 0, terminalHairLength: 0
};
const surfaceProfile = { ...defaultSurfaceProfile };

const BREAST_SHAPE_PRESETS = [
  { id: "round", label: "1. Bulat", values: [0.62, 0.08, 0.35, 0.35, 0.30] },
  { id: "teardrop", label: "2. Tetes air", values: [0.58, 0.22, 0.35, 0.35, 0.30] },
  { id: "bell", label: "3. Lonceng", values: [0.60, 0.28, 0.35, 0.35, 0.30] },
  { id: "conical", label: "4. Kerucut", values: [0.42, 0.12, 0.30, 0.42, 0.30] },
  { id: "east-west", label: "5. Mengarah ke luar", values: [0.52, 0.14, 0.35, 0.35, 0.30] },
  { id: "side-set", label: "6. Berjarak", values: [0.52, 0.12, 0.35, 0.35, 0.30] },
  { id: "close-set", label: "7. Berdekatan", values: [0.52, 0.12, 0.35, 0.35, 0.30] },
  { id: "slender", label: "8. Ramping", values: [0.30, 0.16, 0.28, 0.30, 0.25] },
  { id: "asymmetric", label: "9. Asimetris", values: [0.55, 0.14, 0.35, 0.35, 0.30] },
  { id: "relaxed", label: "10. Relaks", values: [0.52, 0.62, 0.35, 0.30, 0.30] },
  { id: "broad", label: "11. Dasar lebar", values: [0.55, 0.12, 0.35, 0.35, 0.30] },
  { id: "tubular", label: "12. Tubular", values: [0.34, 0.18, 0.30, 0.48, 0.30] }
];
const BREAST_MORPH_NAMES = ["Breast_Volume", "Breast_Ptosis", "Breast_AreolaSize", "Breast_NippleProjection", "Breast_NippleSize"];
let activeBreastShape = "round";

const viewerHost = document.querySelector("#viewer");
const viewer = new HumanViewer(viewerHost, (message) => {
  document.querySelector("#viewer-status").textContent = message;
});

function applyParameter(name, value) {
  if (name === "LeftFingerCurl") return viewer.setFingerCurl("Left", value) > 0;
  if (name === "RightFingerCurl") return viewer.setFingerCurl("Right", value) > 0;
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
      <label class="surface-control">Kategori warna kulit
        <select data-surface="skinTone" ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}>
          ${SKIN_TONE_PRESETS.map((tone) => `<option value="${tone.id}" ${surfaceProfile.skinTone === tone.id ? "selected" : ""}>${tone.label}</option>`).join("")}
        </select>
      </label>
      <label class="surface-control">Penyesuaian warna manual <input type="color" data-surface="skinColor" value="${surfaceProfile.skinColor}" ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}></label>
      <label class="surface-control">Kekasaran permukaan kulit <input type="range" min="0.35" max="1" step="0.01" data-surface="skinRoughness" value="${surfaceProfile.skinRoughness}" ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}><output>${Math.round(surfaceProfile.skinRoughness * 100)}%</output></label>
      <label class="surface-control">Detail mikro kulit (pori & tekstur halus) <input type="range" min="0" max="1" step="0.01" data-surface="skinDetail" value="${surfaceProfile.skinDetail}" ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}><output>${Math.round(surfaceProfile.skinDetail * 100)}%</output></label>
      <p class="surface-note">Warna diterapkan pada mesh/material yang namanya dikenali sebagai permukaan kulit. Tekstur warna asli tetap dipengaruhi peta tekstur GLB.</p>`;
  } else if (selected.id === "breast") {
    surfaceControls.innerHTML = `
      <div class="surface-heading">BENTUK PAYUDARA · PRESET ANATOMI</div>
      <label class="surface-control">Pilihan bentuk dasar
        <select data-breast-preset ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}>
          ${BREAST_SHAPE_PRESETS.map((shape) => `<option value="${shape.id}" ${activeBreastShape === shape.id ? "selected" : ""}>${shape.label}</option>`).join("")}
        </select>
      </label>
      <p class="surface-note">Preset mengisi nilai awal morph. Semua pengaturan di bawah tetap dapat diedit satu per satu. Bentuk akhir bergantung pada morph target yang tersedia di file GLB.</p>`;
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
    { bone: "LeftIndex", label: "Left index finger" },
    { bone: "LeftMiddle", label: "Left middle finger" },
    { bone: "LeftRing", label: "Left ring finger" },
    { bone: "LeftLittle", label: "Left little finger" },
    { bone: "RightThumb", label: "Right thumb" },
    { bone: "RightIndex", label: "Right index finger" },
    { bone: "RightMiddle", label: "Right middle finger" },
    { bone: "RightRing", label: "Right ring finger" },
    { bone: "RightLittle", label: "Right little finger" }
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
document.querySelector("#surface-controls").addEventListener("change", (event) => {
  const presetInput = event.target.closest("[data-breast-preset]");
  if (!presetInput) return;
  const state = store.getState();
  const active = state.modules.breast;
  if (active.locked && !active.manualOverride) return;
  const preset = BREAST_SHAPE_PRESETS.find((shape) => shape.id === presetInput.value);
  if (!preset) return;
  activeBreastShape = preset.id;
  BREAST_MORPH_NAMES.forEach((name, index) => {
    const value = preset.values[index];
    store.setParameter("breast", name, value);
    applyParameter(name, value);
  });
  document.querySelector("#viewer-status").textContent = "Preset bentuk payudara diterapkan sebagai nilai awal. Silakan sesuaikan slider secara manual.";
});

document.querySelector("#surface-controls").addEventListener("input", (event) => {
  const input = event.target.closest("[data-surface]");
  if (!input) return;
  const state = store.getState();
  const active = state.modules[state.selectedModule];
  if (active.locked && !active.manualOverride) return;
  const key = input.dataset.surface;
  if (key === "skinTone") {
    surfaceProfile.skinTone = input.value;
    surfaceProfile.skinColor = SKIN_TONE_PRESETS.find((tone) => tone.id === input.value)?.color ?? defaultSurfaceProfile.skinColor;
    const colorPicker = document.querySelector('[data-surface="skinColor"]');
    if (colorPicker) colorPicker.value = surfaceProfile.skinColor;
  } else {
    surfaceProfile[key] = input.type === "checkbox" ? input.checked : input.type === "range" ? Number(input.value) : input.value;
  }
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
    surfaceProfile.skinTone = defaultSurfaceProfile.skinTone;
    surfaceProfile.skinColor = defaultSurfaceProfile.skinColor;
    surfaceProfile.skinRoughness = defaultSurfaceProfile.skinRoughness;
    surfaceProfile.skinDetail = defaultSurfaceProfile.skinDetail;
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
