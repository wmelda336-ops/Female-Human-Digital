import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MorphTargetController } from "./morph-target-controller.js";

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

  async loadFile(file) {
    if (!file) return;
    if (!/\.(glb|gltf)$/i.test(file.name)) {
      this.onStatus("Pilih file .glb atau .gltf.");
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      const gltf = await this.loader.loadAsync(url);
      this.setModel(gltf.scene);
      this.host.querySelector(".viewer-empty")?.classList.add("hidden");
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
    this.morphController = new MorphTargetController(model, (diagnostics) => {
      this.onStatus(`Model siap. Morph target terhubung: ${diagnostics.bound}; belum tersedia: ${diagnostics.missing.length}.`);
    });
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(center);
    this.controls.target.set(0, 0, 0);
    const largest = Math.max(size.x, size.y, size.z, 1);
    this.camera.position.set(0, largest * 0.35, largest * 2.6);
    this.camera.near = Math.max(largest / 1000, 0.001);
    this.camera.far = largest * 20;
    this.camera.updateProjectionMatrix();
    this.controls.update();
  }

  setView(view) {
    const distance = this.camera.position.distanceTo(this.controls.target) || 4;
    const positions = {
      front: [0, 0, distance],
      back: [0, 0, -distance],
      left: [-distance, 0, 0],
      right: [distance, 0, 0]
    };
    const position = positions[view];
    if (!position) return;
    this.camera.position.set(...position);
    this.controls.update();
  }

  setMorphTarget(name, value) {
    return this.morphController?.set(name, value) ?? false;
  }

  resetCamera() {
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