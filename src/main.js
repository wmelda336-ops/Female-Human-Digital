import { ANATOMY_MODULES } from "./data/anatomy-modules.js";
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
      <div class="section-heading"><span>DIMENSI TUBUH</span></div>
      <label class="field-label" for="height-cm">Tinggi badan <output id="height-output">165 cm</output></label>
      <input id="height-cm" type="range" min="110" max="250" step="1" value="165" />
      <label class="dimension-entry" for="height-number">Masukkan tinggi (cm)
        <input id="height-number" type="number" min="110" max="250" step="1" value="165" inputmode="numeric" />
      </label>
      <label class="field-label" for="weight-kg">Berat badan <output id="weight-output">60 kg</output></label>
      <input id="weight-kg" type="range" min="30" max="450" step="1" value="60" />
      <label class="dimension-entry" for="weight-number">Masukkan berat (kg)
        <input id="weight-number" type="number" min="30" max="450" step="1" value="60" inputmode="numeric" />
      </label>
      <div id="body-metrics" class="surface-note" aria-live="polite">BMI: 22,0 · Profil tubuh sedang</div>
      <div class="section-heading module-heading"><span>ANATOMY MODULES</span><span class="muted">14</span></div>
      <nav id="module-list" class="module-list"></nav>
      <div class="sidebar-actions">
        <button id="reset-dimensions" class="secondary">Reset dimensions</button>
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

// Rentang ukuran fisik untuk kontrol dimensi; nilai morph tetap dinormalisasi 0–1.
const MORPH_CM_RANGES = {
  Face_JawWidth: { label: "Lebar rahang", min: 8, max: 16 },
  Face_CheekVolume: { label: "Lebar area pipi", min: 8, max: 18 },
  Face_EyeArea: { label: "Lebar area mata", min: 1.5, max: 4.5 },
  Face_LipVolume: { label: "Lebar bibir", min: 3, max: 7 },
  Body_ShoulderWidth: { label: "Lebar bahu", min: 25, max: 60 },
  Body_ArmVolume: { label: "Lingkar lengan atas", min: 15, max: 45 },
  Body_LegVolume: { label: "Lingkar paha", min: 25, max: 80 },
  Breast_Volume: { label: "Proyeksi payudara", min: 1, max: 15 },
  Breast_Ptosis: { label: "Penurunan jaringan payudara", min: 0, max: 12 },
  Breast_AreolaSize: { label: "Diameter areola", min: 2, max: 8 },
  Breast_NippleProjection: { label: "Proyeksi puting", min: 0.2, max: 3 },
  Breast_NippleSize: { label: "Ukuran puting", min: 0.3, max: 2.5 },
  Abdomen_Protrusion: { label: "Tonjolan perut", min: 0, max: 25 },
  Abdomen_Laxity: { label: "Kelonggaran kulit perut", min: 0, max: 10 },
  Abdomen_FoldDepth: { label: "Kedalaman lipatan perut", min: 0, max: 6 },
  Waist_Width: { label: "Lebar pinggang", min: 18, max: 55 },
  Hip_Width: { label: "Lebar pinggul", min: 25, max: 65 },
  Buttock_Projection: { label: "Proyeksi bokong", min: 1, max: 15 },
  Neck_Width: { label: "Lebar leher", min: 6, max: 18 },
  Neck_Length: { label: "Panjang leher", min: 6, max: 18 },
  Back_UpperVolume: { label: "Ketebalan punggung atas", min: 1, max: 12 },
  Back_LumbarCurve: { label: "Kedalaman lengkung pinggang belakang", min: 0, max: 10 },
  Limb_ArmLength: { label: "Panjang lengan", min: 45, max: 85 },
  Limb_LegLength: { label: "Panjang tungkai", min: 55, max: 125 },
  Hand_Size: { label: "Panjang tangan", min: 12, max: 24 },
  Foot_Size: { label: "Panjang kaki", min: 16, max: 32 },
  Hair_Length: { label: "Panjang rambut", min: 5, max: 100 }
};
const clampCm = (name, value) => {
  const range = MORPH_CM_RANGES[name];
  if (!range || !Number.isFinite(value)) return null;
  return Math.max(range.min, Math.min(range.max, value));
};
const morphToCm = (name, value) => {
  const range = MORPH_CM_RANGES[name];
  return range ? range.min + Math.max(0, Math.min(1, value)) * (range.max - range.min) : null;
};
const cmToMorph = (name, value) => {
  const range = MORPH_CM_RANGES[name];
  const clamped = clampCm(name, value);
  return range && clamped !== null ? (clamped - range.min) / (range.max - range.min) : null;
};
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
const MODULE_SHAPE_PRESETS = {
  identity: [
    { id: "smooth", label: "Kulit halus", values: { Skin_FineWrinkle: 0.02, Skin_Laxity: 0.02 } },
    { id: "natural", label: "Kulit alami", values: { Skin_FineWrinkle: 0.12, Skin_Laxity: 0.10 } },
    { id: "mature", label: "Kulit matang", values: { Skin_FineWrinkle: 0.28, Skin_Laxity: 0.26 } },
    { id: "aged", label: "Kulit dengan penuaan nyata", values: { Skin_FineWrinkle: 0.48, Skin_Laxity: 0.44 } }
  ],
  face: [
    { id: "oval", label: "Oval", values: { Face_JawWidth: 0.32, Face_CheekVolume: 0.48, Face_EyeArea: 0.42, Face_LipVolume: 0.40 } },
    { id: "round", label: "Bulat", values: { Face_JawWidth: 0.48, Face_CheekVolume: 0.62, Face_EyeArea: 0.42, Face_LipVolume: 0.40 } },
    { id: "square", label: "Persegi", values: { Face_JawWidth: 0.72, Face_CheekVolume: 0.42, Face_EyeArea: 0.40, Face_LipVolume: 0.38 } },
    { id: "heart", label: "Hati", values: { Face_JawWidth: 0.25, Face_CheekVolume: 0.58, Face_EyeArea: 0.48, Face_LipVolume: 0.42 } },
    { id: "long", label: "Panjang", values: { Face_JawWidth: 0.34, Face_CheekVolume: 0.36, Face_EyeArea: 0.38, Face_LipVolume: 0.38 } }
  ],
  body: [
    { id: "slender", label: "Ramping", values: { Body_ShoulderWidth: 0.28, Body_TorsoVolume: 0.24, Body_ArmVolume: 0.24, Body_LegVolume: 0.28 } },
    { id: "average", label: "Sedang / proporsional", values: { Body_ShoulderWidth: 0.45, Body_TorsoVolume: 0.42, Body_ArmVolume: 0.40, Body_LegVolume: 0.42 } },
    { id: "athletic", label: "Atletis", values: { Body_ShoulderWidth: 0.68, Body_TorsoVolume: 0.48, Body_ArmVolume: 0.62, Body_LegVolume: 0.58 } },
    { id: "full", label: "Berisi", values: { Body_ShoulderWidth: 0.48, Body_TorsoVolume: 0.72, Body_ArmVolume: 0.62, Body_LegVolume: 0.68 } }
  ],
  abdomen: [
    { id: "flat", label: "Datar", values: { Abdomen_Protrusion: 0.08, Abdomen_Laxity: 0.05, Abdomen_FoldDepth: 0.02 } },
    { id: "natural", label: "Alami", values: { Abdomen_Protrusion: 0.28, Abdomen_Laxity: 0.18, Abdomen_FoldDepth: 0.12 } },
    { id: "soft", label: "Lembut", values: { Abdomen_Protrusion: 0.52, Abdomen_Laxity: 0.38, Abdomen_FoldDepth: 0.32 } },
    { id: "pronounced", label: "Lipatan lebih terlihat", values: { Abdomen_Protrusion: 0.68, Abdomen_Laxity: 0.62, Abdomen_FoldDepth: 0.58 } }
  ],
  "waist-hip": [
    { id: "straight", label: "Lurus", values: { Waist_Width: 0.52, Hip_Width: 0.48 } },
    { id: "defined", label: "Pinggang tegas", values: { Waist_Width: 0.28, Hip_Width: 0.55 } },
    { id: "curvy", label: "Lekuk pinggang-pinggul", values: { Waist_Width: 0.34, Hip_Width: 0.78 } },
    { id: "wide", label: "Pinggul lebar", values: { Waist_Width: 0.48, Hip_Width: 0.92 } }
  ],
  neck: [
    { id: "slim", label: "Ramping", values: { Neck_Width: 0.25, Neck_Length: 0.72 } },
    { id: "average", label: "Sedang", values: { Neck_Width: 0.48, Neck_Length: 0.50 } },
    { id: "broad", label: "Lebar", values: { Neck_Width: 0.76, Neck_Length: 0.42 } },
    { id: "short", label: "Pendek", values: { Neck_Width: 0.52, Neck_Length: 0.22 } }
  ],
  back: [
    { id: "slim", label: "Ramping", values: { Back_UpperVolume: 0.24, Back_LumbarCurve: 0.36 } },
    { id: "neutral", label: "Netral", values: { Back_UpperVolume: 0.44, Back_LumbarCurve: 0.50 } },
    { id: "muscular", label: "Berotot", values: { Back_UpperVolume: 0.72, Back_LumbarCurve: 0.46 } },
    { id: "arched", label: "Lengkung lumbar lebih nyata", values: { Back_UpperVolume: 0.42, Back_LumbarCurve: 0.78 } }
  ],
  buttock: [
    { id: "subtle", label: "Landai", values: { Buttock_Projection: 0.22 } },
    { id: "natural", label: "Alami", values: { Buttock_Projection: 0.48 } },
    { id: "full", label: "Penuh", values: { Buttock_Projection: 0.74 } },
    { id: "prominent", label: "Menonjol", values: { Buttock_Projection: 0.94 } }
  ],
  limbs: [
    { id: "short", label: "Proporsi lebih pendek", values: { Limb_ArmLength: 0.25, Limb_LegLength: 0.28 } },
    { id: "balanced", label: "Proporsi seimbang", values: { Limb_ArmLength: 0.50, Limb_LegLength: 0.50 } },
    { id: "long-legs", label: "Kaki lebih panjang", values: { Limb_ArmLength: 0.50, Limb_LegLength: 0.78 } },
    { id: "long", label: "Lengan dan kaki lebih panjang", values: { Limb_ArmLength: 0.76, Limb_LegLength: 0.76 } }
  ],
  hands: [
    { id: "small", label: "Kecil", values: { Hand_Size: 0.22 } },
    { id: "average", label: "Sedang", values: { Hand_Size: 0.50 } },
    { id: "large", label: "Besar", values: { Hand_Size: 0.80 } }
  ],
  feet: [
    { id: "small", label: "Kecil", values: { Foot_Size: 0.22 } },
    { id: "average", label: "Sedang", values: { Foot_Size: 0.50 } },
    { id: "large", label: "Besar", values: { Foot_Size: 0.80 } }
  ],
  intimate: [
    { id: "subtle", label: "Kontur minimal", values: { Intimate_PubicMound: 0.25, Intimate_LabiaVolume: 0.25, Intimate_ClitoralContour: 0.25, Intimate_PerinealContour: 0.25, Intimate_AnalContour: 0.25 } },
    { id: "natural", label: "Kontur netral", values: { Intimate_PubicMound: 0.50, Intimate_LabiaVolume: 0.50, Intimate_ClitoralContour: 0.50, Intimate_PerinealContour: 0.50, Intimate_AnalContour: 0.50 } },
    { id: "pronounced", label: "Kontur lebih jelas", values: { Intimate_PubicMound: 0.72, Intimate_LabiaVolume: 0.72, Intimate_ClitoralContour: 0.65, Intimate_PerinealContour: 0.65, Intimate_AnalContour: 0.65 } }
  ],
  hair: [
    { id: "short", label: "Pendek", values: { Hair_Length: 0.18, Hair_Volume: 0.30 } },
    { id: "medium", label: "Sedang", values: { Hair_Length: 0.48, Hair_Volume: 0.52 } },
    { id: "long", label: "Panjang", values: { Hair_Length: 0.82, Hair_Volume: 0.62 } },
    { id: "voluminous", label: "Bervolume", values: { Hair_Length: 0.58, Hair_Volume: 0.90 } }
  ]

};

// Expanded shape libraries. Each preset is a starting profile; sliders remain editable.
const addShapeOptions = (moduleId, options) => MODULE_SHAPE_PRESETS[moduleId].push(...options);
addShapeOptions("identity", [
  { id: "porcelain", label: "Kulit sangat halus", values: { Skin_FineWrinkle: 0.00, Skin_Laxity: 0.00 } },
  { id: "fine-lines", label: "Garis halus ringan", values: { Skin_FineWrinkle: 0.18, Skin_Laxity: 0.08 } },
  { id: "creased", label: "Garis dan lipatan sedang", values: { Skin_FineWrinkle: 0.38, Skin_Laxity: 0.30 } },
  { id: "pronounced-aging", label: "Kerutan dan kelonggaran nyata", values: { Skin_FineWrinkle: 0.68, Skin_Laxity: 0.62 } },
  { id: "high-laxity", label: "Kelonggaran kulit dominan", values: { Skin_FineWrinkle: 0.42, Skin_Laxity: 0.78 } }
]);
addShapeOptions("face", [
  { id: "diamond", label: "Berlian", values: { Face_JawWidth: 0.24, Face_CheekVolume: 0.76, Face_EyeArea: 0.44, Face_LipVolume: 0.42 } },
  { id: "rectangle", label: "Persegi panjang", values: { Face_JawWidth: 0.68, Face_CheekVolume: 0.34, Face_EyeArea: 0.38, Face_LipVolume: 0.36 } },
  { id: "oblong", label: "Lonjong", values: { Face_JawWidth: 0.38, Face_CheekVolume: 0.32, Face_EyeArea: 0.40, Face_LipVolume: 0.38 } },
  { id: "triangle", label: "Segitiga", values: { Face_JawWidth: 0.82, Face_CheekVolume: 0.36, Face_EyeArea: 0.38, Face_LipVolume: 0.40 } },
  { id: "soft-square", label: "Persegi lembut", values: { Face_JawWidth: 0.62, Face_CheekVolume: 0.52, Face_EyeArea: 0.42, Face_LipVolume: 0.42 } },
  { id: "narrow-oval", label: "Oval ramping", values: { Face_JawWidth: 0.20, Face_CheekVolume: 0.38, Face_EyeArea: 0.42, Face_LipVolume: 0.38 } },
  { id: "full-cheek", label: "Pipi penuh", values: { Face_JawWidth: 0.42, Face_CheekVolume: 0.84, Face_EyeArea: 0.42, Face_LipVolume: 0.44 } },
  { id: "angular", label: "Tulang pipi tegas", values: { Face_JawWidth: 0.58, Face_CheekVolume: 0.24, Face_EyeArea: 0.40, Face_LipVolume: 0.38 } }
]);
addShapeOptions("body", [
  { id: "pear", label: "Pir", values: { Body_ShoulderWidth: 0.30, Body_TorsoVolume: 0.42, Body_ArmVolume: 0.34, Body_LegVolume: 0.72 } },
  { id: "apple", label: "Apel", values: { Body_ShoulderWidth: 0.50, Body_TorsoVolume: 0.78, Body_ArmVolume: 0.46, Body_LegVolume: 0.42 } },
  { id: "hourglass", label: "Jam pasir", values: { Body_ShoulderWidth: 0.54, Body_TorsoVolume: 0.42, Body_ArmVolume: 0.38, Body_LegVolume: 0.58 } },
  { id: "inverted-triangle", label: "Segitiga terbalik", values: { Body_ShoulderWidth: 0.86, Body_TorsoVolume: 0.42, Body_ArmVolume: 0.56, Body_LegVolume: 0.38 } },
  { id: "rectangle", label: "Lurus / persegi", values: { Body_ShoulderWidth: 0.48, Body_TorsoVolume: 0.40, Body_ArmVolume: 0.40, Body_LegVolume: 0.44 } },
  { id: "petite", label: "Mungil", values: { Body_ShoulderWidth: 0.22, Body_TorsoVolume: 0.28, Body_ArmVolume: 0.28, Body_LegVolume: 0.30 } },
  { id: "curvy", label: "Berlekuk penuh", values: { Body_ShoulderWidth: 0.52, Body_TorsoVolume: 0.66, Body_ArmVolume: 0.56, Body_LegVolume: 0.72 } },
  { id: "lean-athletic", label: "Atletis ramping", values: { Body_ShoulderWidth: 0.64, Body_TorsoVolume: 0.30, Body_ArmVolume: 0.54, Body_LegVolume: 0.58 } }
]);
addShapeOptions("abdomen", [
  { id: "toned", label: "Kencang", values: { Abdomen_Protrusion: 0.04, Abdomen_Laxity: 0.02, Abdomen_FoldDepth: 0.00 } },
  { id: "gentle-curve", label: "Lengkung ringan", values: { Abdomen_Protrusion: 0.20, Abdomen_Laxity: 0.12, Abdomen_FoldDepth: 0.06 } },
  { id: "rounded", label: "Membulat", values: { Abdomen_Protrusion: 0.72, Abdomen_Laxity: 0.24, Abdomen_FoldDepth: 0.12 } },
  { id: "lower-fullness", label: "Volume perut bawah", values: { Abdomen_Protrusion: 0.58, Abdomen_Laxity: 0.28, Abdomen_FoldDepth: 0.18 } },
  { id: "upper-fullness", label: "Volume perut atas", values: { Abdomen_Protrusion: 0.44, Abdomen_Laxity: 0.20, Abdomen_FoldDepth: 0.10 } },
  { id: "loose-skin", label: "Kulit perut lebih kendur", values: { Abdomen_Protrusion: 0.34, Abdomen_Laxity: 0.78, Abdomen_FoldDepth: 0.46 } },
  { id: "deep-folds", label: "Lipatan lebih dalam", values: { Abdomen_Protrusion: 0.56, Abdomen_Laxity: 0.70, Abdomen_FoldDepth: 0.82 } }
]);
addShapeOptions("waist-hip", [
  { id: "subtle-curve", label: "Lekuk ringan", values: { Waist_Width: 0.42, Hip_Width: 0.56 } },
  { id: "narrow-waist", label: "Pinggang sempit", values: { Waist_Width: 0.16, Hip_Width: 0.58 } },
  { id: "moderate-hip", label: "Pinggul sedang", values: { Waist_Width: 0.42, Hip_Width: 0.62 } },
  { id: "pear-hip", label: "Pinggul dominan", values: { Waist_Width: 0.34, Hip_Width: 0.88 } },
  { id: "broad-waist", label: "Pinggang lebar", values: { Waist_Width: 0.82, Hip_Width: 0.62 } },
  { id: "balanced", label: "Pinggang dan pinggul seimbang", values: { Waist_Width: 0.52, Hip_Width: 0.54 } }
]);
addShapeOptions("neck", [
  { id: "long-slender", label: "Panjang dan ramping", values: { Neck_Width: 0.18, Neck_Length: 0.88 } },
  { id: "long-full", label: "Panjang dan berisi", values: { Neck_Width: 0.62, Neck_Length: 0.82 } },
  { id: "short-broad", label: "Pendek dan lebar", values: { Neck_Width: 0.84, Neck_Length: 0.18 } },
  { id: "medium-long", label: "Sedang cenderung panjang", values: { Neck_Width: 0.42, Neck_Length: 0.66 } },
  { id: "medium-short", label: "Sedang cenderung pendek", values: { Neck_Width: 0.58, Neck_Length: 0.34 } }
]);
addShapeOptions("back", [
  { id: "narrow-shoulder", label: "Punggung atas sempit", values: { Back_UpperVolume: 0.18, Back_LumbarCurve: 0.42 } },
  { id: "wide-upper", label: "Punggung atas lebar", values: { Back_UpperVolume: 0.82, Back_LumbarCurve: 0.42 } },
  { id: "flat-lumbar", label: "Lengkung pinggang landai", values: { Back_UpperVolume: 0.42, Back_LumbarCurve: 0.18 } },
  { id: "pronounced-lumbar", label: "Lengkung pinggang kuat", values: { Back_UpperVolume: 0.42, Back_LumbarCurve: 0.88 } },
  { id: "balanced-back", label: "Punggung seimbang", values: { Back_UpperVolume: 0.50, Back_LumbarCurve: 0.50 } }
]);
addShapeOptions("buttock", [
  { id: "flat", label: "Datar", values: { Buttock_Projection: 0.08 } },
  { id: "rounded", label: "Bulat", values: { Buttock_Projection: 0.62 } },
  { id: "upper-full", label: "Volume bagian atas", values: { Buttock_Projection: 0.78 } },
  { id: "lower-full", label: "Volume bagian bawah", values: { Buttock_Projection: 0.56 } },
  { id: "compact", label: "Ringkas", values: { Buttock_Projection: 0.34 } }
]);
addShapeOptions("limbs", [
  { id: "long-arms", label: "Lengan lebih panjang", values: { Limb_ArmLength: 0.86, Limb_LegLength: 0.48 } },
  { id: "short-arms", label: "Lengan lebih pendek", values: { Limb_ArmLength: 0.18, Limb_LegLength: 0.50 } },
  { id: "long-legs", label: "Tungkai lebih panjang", values: { Limb_ArmLength: 0.48, Limb_LegLength: 0.88 } },
  { id: "short-legs", label: "Tungkai lebih pendek", values: { Limb_ArmLength: 0.50, Limb_LegLength: 0.18 } },
  { id: "slender-limbs", label: "Lengan dan kaki ramping", values: { Limb_ArmLength: 0.50, Limb_LegLength: 0.50 } }
]);
addShapeOptions("hands", [
  { id: "delicate", label: "Telapak kecil dan ramping", values: { Hand_Size: 0.12 } },
  { id: "broad-palm", label: "Telapak lebar", values: { Hand_Size: 0.72 } },
  { id: "long-hand", label: "Tangan panjang", values: { Hand_Size: 0.88 } },
  { id: "compact", label: "Tangan ringkas", values: { Hand_Size: 0.30 } }
]);
addShapeOptions("feet", [
  { id: "narrow", label: "Telapak ramping", values: { Foot_Size: 0.28 } },
  { id: "broad", label: "Telapak lebar", values: { Foot_Size: 0.76 } },
  { id: "long-foot", label: "Telapak panjang", values: { Foot_Size: 0.90 } },
  { id: "compact", label: "Telapak ringkas", values: { Foot_Size: 0.18 } }
]);
addShapeOptions("intimate", [
  { id: "low-profile", label: "Tonjolan mons pubis rendah", values: { Intimate_PubicMound: 0.12, Intimate_LabiaVolume: 0.42, Intimate_ClitoralContour: 0.38, Intimate_PerinealContour: 0.30, Intimate_AnalContour: 0.30 } },
  { id: "full-mound", label: "Volume mons pubis lebih penuh", values: { Intimate_PubicMound: 0.86, Intimate_LabiaVolume: 0.42, Intimate_ClitoralContour: 0.38, Intimate_PerinealContour: 0.30, Intimate_AnalContour: 0.30 } },
  { id: "subtle-contour", label: "Kontur anatomi lembut", values: { Intimate_PubicMound: 0.42, Intimate_LabiaVolume: 0.28, Intimate_ClitoralContour: 0.24, Intimate_PerinealContour: 0.24, Intimate_AnalContour: 0.24 } },
  { id: "full-contour", label: "Kontur anatomi lebih penuh", values: { Intimate_PubicMound: 0.58, Intimate_LabiaVolume: 0.82, Intimate_ClitoralContour: 0.56, Intimate_PerinealContour: 0.52, Intimate_AnalContour: 0.48 } }
]);
addShapeOptions("hair", [
  { id: "pixie", label: "Sangat pendek", values: { Hair_Length: 0.06, Hair_Volume: 0.26 } },
  { id: "bob", label: "Bob", values: { Hair_Length: 0.28, Hair_Volume: 0.58 } },
  { id: "shoulder", label: "Sebahu", values: { Hair_Length: 0.48, Hair_Volume: 0.54 } },
  { id: "mid-back", label: "Panjang punggung tengah", values: { Hair_Length: 0.72, Hair_Volume: 0.58 } },
  { id: "waist", label: "Panjang pinggang", values: { Hair_Length: 0.94, Hair_Volume: 0.62 } },
  { id: "straight", label: "Lurus", values: { Hair_Length: 0.60, Hair_Volume: 0.42 } },
  { id: "wavy", label: "Bergelombang", values: { Hair_Length: 0.58, Hair_Volume: 0.72 } },
  { id: "curly", label: "Keriting", values: { Hair_Length: 0.48, Hair_Volume: 0.88 } },
  { id: "coily", label: "Keriting rapat", values: { Hair_Length: 0.38, Hair_Volume: 0.98 } },
  { id: "fine", label: "Helai halus dan tipis", values: { Hair_Length: 0.56, Hair_Volume: 0.24 } }
]);
const activeModulePresets = {};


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
  applyBodyDimensions(state.heightCm, state.weightKg);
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
  document.querySelector("#height-cm").value = state.heightCm;
  document.querySelector("#height-output").textContent = `${state.heightCm} cm`;
  document.querySelector("#weight-kg").value = state.weightKg;
  document.querySelector("#weight-output").textContent = `${state.weightKg} kg`;
  updateBodyMetrics(state.heightCm, state.weightKg);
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

  const modulePresets = MODULE_SHAPE_PRESETS[selected.id] ?? [];
  if (modulePresets.length) {
    const presetMarkup = `
      <div class="surface-heading">BENTUK DASAR · ${selected.name.toUpperCase()}</div>
      <label class="surface-control">Pilih bentuk dasar
        <select data-module-preset ${state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : ""}>
          ${modulePresets.map((preset) => `<option value="${preset.id}" ${activeModulePresets[selected.id] === preset.id ? "selected" : ""}>${preset.label}</option>`).join("")}
        </select>
      </label>
      <p class="surface-note">Pilihan ini mengisi nilai awal. Semua slider tetap dapat disesuaikan manual setelah preset diterapkan.</p>`;
    surfaceControls.insertAdjacentHTML("afterbegin", presetMarkup);
  }
  const controls = document.querySelector("#morph-controls");
  const targets = MORPH_TARGETS[selected.id] ?? [];
  const morphMarkup = targets.length ? targets.map((name) => {
    const value = state.modules[selected.id].parameters[name] ?? 0;
    const range = MORPH_CM_RANGES[name];
    const disabled = state.modules[selected.id].locked && !state.modules[selected.id].manualOverride ? "disabled" : "";
    if (range) {
      const cmValue = morphToCm(name, value);
      return `<label class="morph-control"><span>${range.label} (cm)</span><input type="number" min="${range.min}" max="${range.max}" step="0.1" inputmode="decimal" value="${cmValue.toFixed(1)}" data-morph-cm="${name}" ${disabled}><output>cm</output></label>`;
    }
    return `<label class="morph-control"><span>${name.replaceAll("_", " ")}</span><input type="range" min="0" max="1" step="0.01" value="${value}" data-morph="${name}" ${disabled}><output>${Math.round(value * 100)}%</output></label>`;
  }).join("") + `<p class="surface-note">Ukuran cm adalah rentang kontrol estimasi yang dipetakan ke nilai morph 0–1. Ukuran fisik akhir bergantung pada skala dan morph target di file GLB.</p>` : `<p class="editor-note">Belum ada morph target yang ditetapkan untuk modul ini.</p>`;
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

function updateBodyMetrics(heightCm, weightKg) {
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  const profile = bmi < 18.5 ? "Ramping" : bmi < 25 ? "Sedang" : bmi < 30 ? "Berisi" : "Volume tubuh lebih besar";
  const node = document.querySelector("#body-metrics");
  if (node) node.textContent = `BMI: ${bmi.toFixed(1).replace(".", ",")} · Profil ${profile} (indikator umum)`;
}
function applyBodyDimensions(heightCm, weightKg) {
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  const fullness = Math.max(0, Math.min(1, (bmi - 17) / 18));
  const morphs = {
    Body_TorsoVolume: 0.12 + fullness * 0.68,
    Body_ArmVolume: 0.12 + fullness * 0.62,
    Body_LegVolume: 0.16 + fullness * 0.66,
    Abdomen_Protrusion: 0.05 + fullness * 0.78,
    Abdomen_Laxity: 0.04 + fullness * 0.48,
    Waist_Width: 0.18 + fullness * 0.72,
    Hip_Width: 0.28 + fullness * 0.62,
    Breast_Volume: 0.22 + fullness * 0.55,
    Buttock_Projection: 0.18 + fullness * 0.62
  };
  viewer.setBodyDimensions(heightCm);
  store.setDimensions(heightCm, weightKg);
  const dimensionParameters = {
    body: { Body_TorsoVolume: morphs.Body_TorsoVolume, Body_ArmVolume: morphs.Body_ArmVolume, Body_LegVolume: morphs.Body_LegVolume },
    abdomen: { Abdomen_Protrusion: morphs.Abdomen_Protrusion, Abdomen_Laxity: morphs.Abdomen_Laxity },
    "waist-hip": { Waist_Width: morphs.Waist_Width, Hip_Width: morphs.Hip_Width },
    breast: { Breast_Volume: morphs.Breast_Volume },
    buttock: { Buttock_Projection: morphs.Buttock_Projection }
  };
  store.setParameters(dimensionParameters);
  const updatedState = store.getState();
  for (const [moduleId, parameters] of Object.entries(dimensionParameters)) {
    const moduleState = updatedState.modules[moduleId];
    // Keep locked sections unchanged unless the user explicitly enables Manual Override.
    if (moduleState.locked && !moduleState.manualOverride) continue;
    for (const [name, value] of Object.entries(parameters)) applyParameter(name, value);
  }
  updateBodyMetrics(heightCm, weightKg);
}
document.querySelector("#height-cm").addEventListener("input", (event) => {
  const height = Number(event.target.value);
  const weight = Number(document.querySelector("#weight-kg").value);
  document.querySelector("#height-output").textContent = `${height} cm`;
  document.querySelector("#height-number").value = height;
  applyBodyDimensions(height, weight);
});
document.querySelector("#weight-kg").addEventListener("input", (event) => {
  const weight = Number(event.target.value);
  const height = Number(document.querySelector("#height-cm").value);
  document.querySelector("#weight-output").textContent = `${weight} kg`;
  document.querySelector("#weight-number").value = weight;
  applyBodyDimensions(height, weight);
});

document.querySelector("#height-number").addEventListener("input", (event) => {
  const value = Number(event.target.value);
  if (event.target.value.trim() === "" || !Number.isFinite(value) || value < 110 || value > 250) return;
  document.querySelector("#height-cm").value = value;
  document.querySelector("#height-output").textContent = `${value} cm`;
  applyBodyDimensions(value, Number(document.querySelector("#weight-kg").value));
});
document.querySelector("#height-number").addEventListener("change", (event) => {
  const value = Math.max(110, Math.min(250, Math.round(Number(event.target.value) || 165)));
  event.target.value = value;
  document.querySelector("#height-cm").value = value;
  document.querySelector("#height-output").textContent = `${value} cm`;
  applyBodyDimensions(value, Number(document.querySelector("#weight-kg").value));
});
document.querySelector("#weight-number").addEventListener("input", (event) => {
  const value = Number(event.target.value);
  if (event.target.value.trim() === "" || !Number.isFinite(value) || value < 30 || value > 450) return;
  document.querySelector("#weight-kg").value = value;
  document.querySelector("#weight-output").textContent = `${value} kg`;
  applyBodyDimensions(Number(document.querySelector("#height-cm").value), value);
});
document.querySelector("#weight-number").addEventListener("change", (event) => {
  const value = Math.max(30, Math.min(450, Math.round(Number(event.target.value) || 60)));
  event.target.value = value;
  document.querySelector("#weight-kg").value = value;
  document.querySelector("#weight-output").textContent = `${value} kg`;
  applyBodyDimensions(Number(document.querySelector("#height-cm").value), value);
});

store.subscribe(renderModules);
renderModules(store.getState());

moduleList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-module]");
  if (button) store.selectModule(button.dataset.module);
});


document.querySelector("#lock-module").addEventListener("change", (event) => store.setLocked(store.getState().selectedModule, event.target.checked));
document.querySelector("#manual-override").addEventListener("change", (event) => store.setManualOverride(store.getState().selectedModule, event.target.checked));

document.querySelector("#surface-controls").addEventListener("change", (event) => {
  const modulePresetInput = event.target.closest("[data-module-preset]");
  if (modulePresetInput) {
    const state = store.getState();
    const moduleId = state.selectedModule;
    const active = state.modules[moduleId];
    if (active.locked && !active.manualOverride) return;
    const preset = (MODULE_SHAPE_PRESETS[moduleId] ?? []).find((item) => item.id === modulePresetInput.value);
    if (!preset) return;
    activeModulePresets[moduleId] = preset.id;
    for (const [name, value] of Object.entries(preset.values)) {
      store.setParameter(moduleId, name, value);
      applyParameter(name, value);
    }
    document.querySelector("#viewer-status").textContent = "Bentuk dasar diterapkan. Nilainya masih dapat diedit melalui slider.";
    return;
  }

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
  const cmInput = event.target.closest("[data-morph-cm]");
  const input = event.target.closest("[data-morph]");
  if (!cmInput && !input) return;
  const morphName = cmInput?.dataset.morphCm ?? input.dataset.morph;
  if (cmInput && cmInput.value.trim() === "") return;
  const value = cmInput ? cmToMorph(morphName, Number(cmInput.value)) : Number(input.value);
  if (value === null || !Number.isFinite(value)) return;
  const appliedToModel = viewer.setMorphTarget(morphName, value);
  const output = (cmInput ?? input).parentElement.querySelector("output");
  if (output && input) output.textContent = `${Math.round(value * 100)}%`;
  if (!appliedToModel) document.querySelector("#viewer-status").textContent = `Morph target ${morphName} belum ditemukan pada GLB yang dimuat.`;
});
document.querySelector("#morph-controls").addEventListener("change", (event) => {
  const rigInput = event.target.closest("[data-rig]");
  if (rigInput) {
    const moduleId = rigInput.dataset.rig.includes("Toe") ? "feet" : "hands";
    store.setParameter(moduleId, rigInput.dataset.rig, Number(rigInput.value));
    return;
  }
  const cmInput = event.target.closest("[data-morph-cm]");
  const input = event.target.closest("[data-morph]");
  if (!cmInput && !input) return;
  const morphName = cmInput?.dataset.morphCm ?? input.dataset.morph;
  let value;
  if (cmInput) {
    const bounded = clampCm(morphName, Number(cmInput.value));
    if (bounded === null) {
      const current = store.getState().modules[store.getState().selectedModule].parameters[morphName] ?? 0;
      cmInput.value = morphToCm(morphName, current).toFixed(1);
      return;
    }
    cmInput.value = bounded.toFixed(1);
    value = cmToMorph(morphName, bounded);
  } else {
    value = Number(input.value);
  }
  if (value === null || !Number.isFinite(value)) return;
  store.setParameter(store.getState().selectedModule, morphName, value);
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
document.querySelector("#reset-dimensions").addEventListener("click", () => { store.resetDimensions(); document.querySelector("#height-cm").value = 165; document.querySelector("#weight-kg").value = 60; document.querySelector("#height-output").textContent = "165 cm"; document.querySelector("#weight-output").textContent = "60 kg"; document.querySelector("#height-number").value = 165; document.querySelector("#weight-number").value = 60; applyBodyDimensions(165, 60); });
document.querySelector("#reset-all").addEventListener("click", () => {
  Object.assign(surfaceProfile, defaultSurfaceProfile);
  viewer.setSurfaceProfile(surfaceProfile);
  store.resetAll();
  document.querySelector("#height-cm").value = 165;
  document.querySelector("#weight-kg").value = 60;
  document.querySelector("#height-output").textContent = "165 cm";
  document.querySelector("#weight-output").textContent = "60 kg";
  document.querySelector("#height-number").value = 165;
  document.querySelector("#weight-number").value = 60;
  applyBodyDimensions(165, 60);
});
document.querySelector("#reset-camera").addEventListener("click", () => viewer.resetCamera());
document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => viewer.setView(button.dataset.view)));
document.querySelector("#model-file").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (file) {
    await viewer.loadFile(file);
    viewer.setSurfaceProfile(surfaceProfile);
    const state = store.getState();
    viewer.setBodyDimensions(state.heightCm);
    for (const module of ANATOMY_MODULES) {
      for (const [name, value] of Object.entries(state.modules[module.id].parameters)) applyParameter(name, value);
    }
  }
});
