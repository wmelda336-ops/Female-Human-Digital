import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MorphTargetController } from "./morph-target-controller.js";
import { RigController } from "./rig-controller.js";

export class HumanViewer {
  constructor(host, onStatus = () => {}) {
    this.host = host;
    this.onStatus = onStatus;
    this.loader = new GLTFLoader();
    this.model = null;
    this.disposed = false;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#111b24");
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
    this.camera.position.set(0, 1.1, 4.2);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.host.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.target.set(0, 1, 0);
    this.controls.minDistance = 1;
    this.controls.maxDistance = 10;

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x26313b, 2));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(3, 5, 4);
    this.scene.add(key);
    const fill = new THREE.DirectionalLight(0x8baac4, 0.8);
    fill.position.set(-4, 2, -3);
    this.scene.add(fill);

    const grid = new THREE.GridHelper(6, 24, 0x40515e, 0x273641);
    grid.position.y = 0;
    this.scene.add(grid);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.host);
    this.handleContextLost = (event) => {
      event.preventDefault();
      this.onStatus("WebGL context lost. Menunggu pemulihan…");
    };
    this.handleContextRestored = () => this.onStatus("WebGL context restored.");
    this.renderer.domElement.addEventListener("webglcontextlost", this.handleContextLost);
    this.renderer.domElement.addEventListener("webglcontextrestored", this.handleContextRestored);
    this.resize();
    this.animate();
  }

  async loadUrl(url) {
    try {
      const gltf = await this.loader.loadAsync(url);
      this.#attachGltf(gltf);
      return true;
    } catch (error) {
      this.onStatus("Model bawaan gagal dimuat: " + error.message + ". Anda masih dapat memilih file GLB/GLTF sendiri.");
      return false;
    }
  }

  #attachGltf(gltf) {
    this.setModel(gltf.scene);
    this.host.querySelector(".viewer-empty")?.classList.add("hidden");
    const meshCount = [];
    gltf.scene.traverse((node) => { if (node.isMesh) meshCount.push(node); });
    const diagnostics = this.morphController?.getDiagnostics();
    const missing = diagnostics?.missing ?? [];
    const morphSummary = diagnostics
      ? "Morph target: " + diagnostics.bound + " terhubung, " + missing.length + " belum tersedia."
      : "Diagnostik morph target belum tersedia.";
    const missingSummary = missing.length ? " Target belum tersedia: " + missing.join(", ") + "." : "";
    this.onStatus("Model dimuat: " + meshCount.length + " mesh, " + gltf.animations.length + " animasi. " + morphSummary + missingSummary);
  }

  async loadFile(file) {
    if (!file) return;
    if (!/\.(glb|gltf)$/i.test(file.name)) {
      this.onStatus("Pilih file .glb atau .gltf.");
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      const gltf = await this.loader.loadAsync(url);
      this.#attachGltf(gltf);
      const meshCount = [];
      gltf.scene.traverse((node) => { if (node.isMesh) meshCount.push(node); });
      const diagnostics = this.morphController?.getDiagnostics();
      const missing = diagnostics?.missing ?? [];
      const morphSummary = diagnostics
        ? `Morph target: ${diagnostics.bound} terhubung, ${missing.length} belum tersedia.`
        : "Diagnostik morph target belum tersedia.";
      const missingSummary = missing.length ? ` Target belum tersedia: ${missing.join(", ")}.` : "";
      this.onStatus(`Model dimuat: ${meshCount.length} mesh, ${gltf.animations.length} animasi. ${morphSummary}${missingSummary}`);
    } catch (error) {
      this.onStatus(`Gagal memuat model: ${error.message}`);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  setModel(model) {
    if (this.model) this.scene.remove(this.model);
    this.model = model;
    this.scene.add(model);
    this.surfaceMeshes = { skin: [], hair: [] };
    model.traverse((node) => {
      if (!node.isMesh) return;
      const objectName = node.name ?? "";
      const materialNames = (Array.isArray(node.material) ? node.material : [node.material])
        .filter(Boolean).map((material) => material.name ?? "").join(" ");
      const label = `${objectName} ${materialNames}`.toLowerCase();
      if (/(hair|brow|eyelash|lash|beard|mustache|bodyhair|scalp)/i.test(label)) {
        this.surfaceMeshes.hair.push(node);
      } else if (/(skin|body|face|head|nose|nostril|ear|lip|torso|chest|breast|areola|nipple|abdomen|arm|leg|hand|foot|neck|back|hip|buttock|pelvis|vulva|mons|labia|clitoral|perineum|anal)/i.test(label)) {
        this.surfaceMeshes.skin.push(node);
      }
    });
    for (const mesh of [...this.surfaceMeshes.skin, ...this.surfaceMeshes.hair]) {
      const source = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const copies = source.map((material) => {
        const copy = material?.clone() ?? material;
        if (copy?.color) copy.userData.fhdBaseColor = copy.color.clone();
        if (copy?.normalScale) copy.userData.fhdBaseNormalScale = copy.normalScale.clone();
        return copy;
      });
      mesh.material = Array.isArray(mesh.material) ? copies : copies[0];
    }
    this.surfaceProfile = {
      skinColor: "#ffffff", skinRoughness: 0.78, skinDetail: 0.55,
      hairColor: "#30251f", hairRoughness: 0.62, hairVisible: true,
      vellusHairVisible: true, terminalHairVisible: true
    };
    this.#applySurfaceProfile();
    this.rigController = new RigController(model);
    this.morphController = new MorphTargetController(model, (diagnostics) => {
      this.onStatus(`Model siap. Morph target terhubung: ${diagnostics.bound}; belum tersedia: ${diagnostics.missing.length}.`);
    });
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    this.baseModelHeight = size.y;
    this.baseModelScale = model.scale.clone();
    const center = box.getCenter(new THREE.Vector3());
    // Keep the model upright on the ground grid and center its horizontal axes.
    model.position.x -= center.x;
    model.position.y -= box.min.y;
    model.position.z -= center.z;
    const target = new THREE.Vector3(0, size.y * 0.5, 0);
    this.controls.target.copy(target);
    const verticalFov = THREE.MathUtils.degToRad(this.camera.fov);
    const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * Math.max(this.camera.aspect, 0.25));
    const fitHeight = (size.y * 0.5) / Math.tan(verticalFov / 2);
    const fitWidth = Math.max(size.x, size.z) * 0.5 / Math.tan(horizontalFov / 2);
    const distance = Math.max(fitHeight, fitWidth, size.z) * 1.22;
    this.camera.near = Math.max(Math.min(size.x, size.y, size.z) / 1000, 0.001);
    this.camera.far = Math.max(distance * 12, 100);
    this.camera.position.set(target.x, target.y, target.z + distance);
    this.camera.updateProjectionMatrix();
    this.cameraHome = { position: this.camera.position.clone(), target: target.clone() };
    this.controls.minDistance = Math.max(Math.min(size.x, size.y, size.z) * 0.15, 0.05);
    this.controls.maxDistance = Math.max(distance * 5, 20);
    this.controls.update();
  }

  setBodyDimensions(heightCm) {
    if (!this.model || !this.baseModelHeight) return false;
    const safeHeight = THREE.MathUtils.clamp(Number(heightCm) || 165, 110, 250);
    const heightScale = safeHeight / 165;
    // Height changes stature on the vertical axis only. Weight-driven morphs
    // independently control body volume, avoiding unintended global widening.
    this.model.scale.copy(this.baseModelScale);
    this.model.scale.y = this.baseModelScale.y * heightScale;
    const box = new THREE.Box3().setFromObject(this.model);
    const center = box.getCenter(new THREE.Vector3());
    this.controls.target.y = center.y;
    this.controls.update();
    return true;
  }

  setView(view) {
    const target = this.controls.target.clone();
    const offset = this.camera.position.clone().sub(target);
    const distance = offset.length() || 4;
    const verticalOffset = offset.y;
    const horizontalDistance = Math.sqrt(Math.max(distance * distance - verticalOffset * verticalOffset, 0.01));
    const directions = {
      front: [0, 0, 1],
      back: [0, 0, -1],
      left: [-1, 0, 0],
      right: [1, 0, 0]
    };
    const direction = directions[view];
    if (!direction) return;
    this.camera.position.set(
      target.x + direction[0] * horizontalDistance,
      target.y + verticalOffset,
      target.z + direction[2] * horizontalDistance
    );
    this.camera.lookAt(target);
    this.controls.update();
  }

  setSurfaceProfile(profile = {}) {
    this.surfaceProfile = { ...this.surfaceProfile, ...profile };
    this.#applySurfaceProfile();
    return {
      skinMeshes: this.surfaceMeshes?.skin.length ?? 0,
      hairMeshes: this.surfaceMeshes?.hair.length ?? 0
    };
  }

  #applySurfaceProfile() {
    if (!this.surfaceMeshes || !this.surfaceProfile) return;
    const apply = (meshes, color, roughness) => {
      for (const mesh of meshes) {
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const material of materials) {
          if (!material) continue;
          if (material.color) {
            if (color === "#ffffff" && material.userData.fhdBaseColor) {
              material.color.copy(material.userData.fhdBaseColor);
            } else {
              material.color.set(color);
            }
          }
          if ("roughness" in material) material.roughness = roughness;
          if (meshes === this.surfaceMeshes.skin && material.normalScale) {
            const baseScale = material.userData.fhdBaseNormalScale ?? new THREE.Vector2(1, 1);
            const detail = THREE.MathUtils.clamp(this.surfaceProfile.skinDetail ?? 0.55, 0, 1);
            material.normalScale.copy(baseScale).multiplyScalar(detail * 1.8);
          }
          material.needsUpdate = true;
        }
      }
    };
    apply(this.surfaceMeshes.skin, this.surfaceProfile.skinColor, this.surfaceProfile.skinRoughness);
    apply(this.surfaceMeshes.hair, this.surfaceProfile.hairColor, this.surfaceProfile.hairRoughness);
    const densityLevel = (value) => value < 0.34 ? "low" : value < 0.67 ? "medium" : "high";
    const vellusLevel = densityLevel(this.surfaceProfile.vellusHairDensity ?? 1);
    const terminalLevel = densityLevel(this.surfaceProfile.terminalHairDensity ?? 1);
    const thicknessLevel = (value) => value < 0.5 ? "fine" : "thick";
    const vellusThickness = thicknessLevel(this.surfaceProfile.vellusHairThickness ?? 0);
    const terminalThickness = thicknessLevel(this.surfaceProfile.terminalHairThickness ?? 0);
    const lengthLevel = (value) => value < 0.5 ? "short" : "long";
    const vellusLength = lengthLevel(this.surfaceProfile.vellusHairLength ?? 0);
    const terminalLength = lengthLevel(this.surfaceProfile.terminalHairLength ?? 0);
    for (const mesh of this.surfaceMeshes.hair) {
      const name = (mesh.name ?? "").toLowerCase();
      if (name.includes("bodyhair_vellus")) {
        mesh.visible = Boolean(this.surfaceProfile.vellusHairVisible) && name.endsWith("_" + vellusLevel + "_" + vellusThickness + "_" + vellusLength);
      } else if (name.includes("bodyhair_terminal")) {
        mesh.visible = Boolean(this.surfaceProfile.terminalHairVisible) && name.endsWith("_" + terminalLevel + "_" + terminalThickness + "_" + terminalLength);
      } else if (name.includes("eyebrow") || name.includes("eyelash") || name.includes("lash")) {
        mesh.visible = true;
      } else {
        mesh.visible = Boolean(this.surfaceProfile.hairVisible);
      }
    }
  }

  setMorphTarget(name, value) {
    return this.morphController?.set(name, value) ?? false;
  }

  setFingerCurl(side, value) {
    return this.rigController?.setFingerCurl(side, value) ?? 0;
  }

  setDigitCurl(boneName, value) {
    return this.rigController?.setDigitCurl(boneName, value) ?? false;
  }

  resetCamera() {
    if (this.cameraHome) {
      this.camera.position.copy(this.cameraHome.position);
      this.controls.target.copy(this.cameraHome.target);
      this.controls.update();
      return;
    }
    this.camera.position.set(0, 1.1, 4.2);
    this.controls.target.set(0, 1, 0);
    this.controls.update();
  }

  resize() {
    if (this.disposed) return;
    const width = Math.max(this.host.clientWidth, 1);
    const height = Math.max(this.host.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  animate() {
    if (this.disposed) return;
    requestAnimationFrame(() => this.animate());
    if (document.hidden) return;
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.removeEventListener("webglcontextlost", this.handleContextLost);
    this.renderer.domElement.removeEventListener("webglcontextrestored", this.handleContextRestored);
  }
}