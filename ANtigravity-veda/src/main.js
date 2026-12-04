import { SceneManager } from './scene/SceneManager.js';
import { CameraAnimator } from './scene/CameraAnimator.js';
import { TextureManager } from './loaders/TextureManager.js';
import { ModelLoader } from './loaders/ModelLoader.js';
import { OrganSelector } from './interaction/OrganSelector.js';
import { RaycasterController } from './interaction/RaycasterController.js';
import { HotspotManager } from './interaction/HotspotManager.js';
import { ClippingManager } from './clipping/ClippingManager.js';
import { SpeechNarration } from './audio/SpeechNarration.js';
import { SnapshotExport } from './utils/SnapshotExport.js';
import { UIManager } from './ui/UIManager.js';

class AntigravityVedaApp {
  constructor() {
    this.container = document.getElementById('canvas-container');
    
    // Core systems
    this.sceneManager = new SceneManager(this.container);
    this.cameraAnimator = new CameraAnimator(this.sceneManager.camera, this.sceneManager.controls);
    this.textureManager = new TextureManager();
    this.modelLoader = new ModelLoader(this.textureManager);
    
    this.organSelector = new OrganSelector(this.modelLoader.rootAnatomyGroup);
    this.clipping = new ClippingManager(this.sceneManager.scene, this.modelLoader.rootAnatomyGroup);
    
    this.speech = new SpeechNarration((state) => {
      this.uiManager.setAudioState(state);
    });

    this.snapshot = new SnapshotExport(
      this.sceneManager.renderer,
      this.sceneManager.scene,
      this.sceneManager.camera
    );

    this.hotspots = new HotspotManager(
      this.sceneManager.camera,
      document.body,
      this.onHotspotClicked.bind(this)
    );

    this.uiManager = new UIManager(this);

    this.raycaster = new RaycasterController(
      this.sceneManager.camera,
      this.sceneManager.scene,
      this.sceneManager.renderer.domElement,
      this.onOrganClicked.bind(this),
      this.onOrganHovered.bind(this)
    );

    this.init();
  }

  async init() {
    // Add root anatomy group to scene
    this.sceneManager.scene.add(this.modelLoader.rootAnatomyGroup);

    // Load models with progress telemetry
    try {
      await this.modelLoader.loadAllOrgans((percent, text) => {
        this.uiManager.updateProgress(percent, text);
      });
    } catch (err) {
      console.error('Model loading exception:', err);
    }

    // Default: Enable subtle Ghost Mode for outer skin so internal organs are visible immediately
    this.organSelector.setGhostMode(true);
    this.organSelector.setOuterOpacity(0.2);
    if (this.uiManager.btnGhostMode) this.uiManager.btnGhostMode.classList.add('active');

    // Hide loading screen
    setTimeout(() => {
      this.uiManager.setLoading(false);
    }, 400);

    // Start render loop
    this.animate();
  }

  onOrganClicked(hitObject) {
    if (!hitObject) {
      this.organSelector.clearSelection();
      this.uiManager.closeMedicalCard();
      return;
    }

    this.selectOrgan(hitObject);
  }

  onHotspotClicked(organId, targetPosition) {
    const mesh = this.modelLoader.loadedOrgans.get(organId);
    if (mesh) {
      this.selectOrgan(mesh);
    }
  }

  selectOrgan(organObject) {
    const selected = this.organSelector.select(organObject);
    if (selected) {
      const organId = selected.name;
      this.cameraAnimator.focusOn(selected);
      if (selected.userData?.isBP3D) {
        this.uiManager.displayBP3DCard(organId);
      } else {
        this.uiManager.openMedicalCard(organId);
      }
    }
  }

  onOrganHovered(hitObject) {
    // Hover cursor feedback handled in RaycasterController
  }

  animate() {
    requestAnimationFrame(this.animate.bind(this));

    // Render frame
    this.sceneManager.render();

    // Update 3D landmark pins to screen space
    this.hotspots.update();

    // Update telemetry in UI
    this.uiManager.updateTelemetry(
      this.sceneManager.fps,
      this.sceneManager.triangles,
      this.sceneManager.drawCalls
    );
  }
}

// Bootstrap application on DOM load
window.addEventListener('DOMContentLoaded', () => {
  window.__APP__ = new AntigravityVedaApp();
});
