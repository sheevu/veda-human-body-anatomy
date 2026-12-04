import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * SceneManager
 * Initializes WebGL renderer, studio lighting, perspective camera,
 * OrbitControls with mobile touch support, and responsive resizing.
 */
export class SceneManager {
  constructor(canvasContainer) {
    this.container = canvasContainer;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0f1d); // Deep dark medical slate

    this.width = this.container.clientWidth || window.innerWidth;
    this.height = this.container.clientHeight || window.innerHeight;

    // Camera setup
    this.camera = new THREE.PerspectiveCamera(45, this.width / this.height, 0.05, 50);
    this.camera.position.set(0, 1.2, 3.2);

    // WebGL Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    
    // Enable local clipping plane support for slicing
    this.renderer.localClippingEnabled = true;

    this.container.appendChild(this.renderer.domElement);

    // OrbitControls with mobile gesture optimization
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.target.set(0, 1.1, 0);
    this.controls.minDistance = 0.2;
    this.controls.maxDistance = 7.5;
    this.controls.maxPolarAngle = Math.PI - 0.05; // avoid camera flipping under floor

    // Touch gesture mapping for mobile
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN
    };

    // Performance telemetry
    this.fps = 60;
    this.frames = 0;
    this.lastTime = performance.now();
    this.triangles = 0;
    this.drawCalls = 0;

    this._setupLighting();
    this._setupEnvironment();
    this._bindEvents();
  }

  _setupLighting() {
    // Ambient / Hemisphere light
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x090d16, 1.2);
    hemiLight.position.set(0, 10, 0);
    this.scene.add(hemiLight);

    // Key Light (Main warm key)
    this.keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    this.keyLight.position.set(3, 4, 3);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 15;
    this.keyLight.shadow.camera.left = -2;
    this.keyLight.shadow.camera.right = 2;
    this.keyLight.shadow.camera.top = 2.5;
    this.keyLight.shadow.camera.bottom = -1;
    this.keyLight.shadow.bias = -0.0005;
    this.scene.add(this.keyLight);

    // Fill Light (Cool cyan-tinted fill)
    this.fillLight = new THREE.DirectionalLight(0x7dd3fc, 1.4);
    this.fillLight.position.set(-3, 2, 2);
    this.scene.add(this.fillLight);

    // Rim / Back Light (High intensity cyan edge highlight for organs)
    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 2.6);
    this.rimLight.position.set(0, 3, -3.5);
    this.scene.add(this.rimLight);

    // Under-light for upward bounce illumination
    const underLight = new THREE.DirectionalLight(0x1e293b, 0.8);
    underLight.position.set(0, -2, 0);
    this.scene.add(underLight);
  }

  _setupEnvironment() {
    // Subtle medical circular pedestal
    const pedestalGeo = new THREE.CylinderGeometry(1.2, 1.3, 0.05, 48);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x0e1726,
      roughness: 0.6,
      metalness: 0.2
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.set(0, -0.025, 0);
    pedestal.receiveShadow = true;
    this.scene.add(pedestal);

    // Outer glow ring
    const ringGeo = new THREE.RingGeometry(1.28, 1.32, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.5
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.001;
    this.scene.add(ring);

    // Subtle radial grid helper
    const gridHelper = new THREE.PolarGridHelper(1.8, 8, 8, 48, 0x1e293b, 0x0f172a);
    gridHelper.position.y = 0.002;
    this.scene.add(gridHelper);
  }

  _bindEvents() {
    window.addEventListener('resize', this.onWindowResize.bind(this));
  }

  onWindowResize() {
    this.width = this.container.clientWidth || window.innerWidth;
    this.height = this.container.clientHeight || window.innerHeight;

    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }

  updateMetrics() {
    this.frames++;
    const now = performance.now();
    if (now >= this.lastTime + 1000) {
      this.fps = Math.round((this.frames * 1000) / (now - this.lastTime));
      this.frames = 0;
      this.lastTime = now;
      this.triangles = this.renderer.info.render.triangles;
      this.drawCalls = this.renderer.info.render.calls;
    }
  }

  render() {
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.updateMetrics();
  }
}
