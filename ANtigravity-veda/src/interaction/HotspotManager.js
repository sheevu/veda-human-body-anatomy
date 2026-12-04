import * as THREE from 'three';

/**
 * HotspotManager
 * Manages 3D-to-2D screen-space landmark anchor pins on the organ models.
 * Tracks structural landmarks (e.g. Aortic Arch, Frontal Lobe, Renal Cortex)
 * with pulsing visual markers and click-to-focus interactivity.
 */
export class HotspotManager {
  constructor(camera, container, onHotspotClick) {
    this.camera = camera;
    this.container = container;
    this.onHotspotClick = onHotspotClick;
    this.hotspots = [];
    this.overlayElement = null;
    this.visible = true;

    this._createOverlayContainer();
    this._initLandmarks();
  }

  _createOverlayContainer() {
    this.overlayElement = document.createElement('div');
    this.overlayElement.className = 'hotspot-overlay-container';
    this.container.appendChild(this.overlayElement);
  }

  _initLandmarks() {
    // Curated high-yield structural landmarks mapped onto the 3D models
    const landmarks = [
      {
        id: 'aortic-arch',
        organId: 'heart',
        label: 'Aortic Arch',
        subtitle: 'Systemic outflow trunk',
        position: new THREE.Vector3(0.045, 1.34, 0.085)
      },
      {
        id: 'left-ventricle',
        organId: 'heart',
        label: 'Left Ventricle',
        subtitle: 'High-pressure muscular pump',
        position: new THREE.Vector3(0.085, 1.16, 0.095)
      },
      {
        id: 'frontal-lobe',
        organId: 'brain',
        label: 'Frontal Cortex',
        subtitle: 'Executive cognition & planning',
        position: new THREE.Vector3(0.0, 2.26, 0.075)
      },
      {
        id: 'cerebellum',
        organId: 'brain',
        label: 'Cerebellum',
        subtitle: 'Motor coordination & balance',
        position: new THREE.Vector3(0.0, 2.12, -0.11)
      },
      {
        id: 'superior-lobe',
        organId: 'lungs',
        label: 'Right Pulmonary Apex',
        subtitle: 'Superior respiratory lobe',
        position: new THREE.Vector3(-0.13, 1.33, 0.04)
      },
      {
        id: 'hepatic-porta',
        organId: 'liver',
        label: 'Porta Hepatis',
        subtitle: 'Portal vein & biliary junction',
        position: new THREE.Vector3(-0.11, 0.91, 0.085)
      },
      {
        id: 'renal-cortex',
        organId: 'kidneys',
        label: 'Left Renal Cortex',
        subtitle: 'Glomerular filtration zone',
        position: new THREE.Vector3(0.14, 0.72, -0.065)
      },
      {
        id: 'gastric-fundus',
        organId: 'stomach',
        label: 'Gastric Fundus',
        subtitle: 'Acid-secreting upper reservoir',
        position: new THREE.Vector3(0.16, 0.94, 0.12)
      }
    ];

    landmarks.forEach(item => {
      const pinEl = document.createElement('div');
      pinEl.className = 'hotspot-pin interactive';
      pinEl.dataset.id = item.id;
      pinEl.innerHTML = `
        <div class="hotspot-beacon">
          <div class="hotspot-pulse"></div>
          <div class="hotspot-dot"></div>
        </div>
        <div class="hotspot-tag">
          <span class="hotspot-title">${item.label}</span>
          <span class="hotspot-sub">${item.subtitle}</span>
        </div>
      `;

      pinEl.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.onHotspotClick) {
          this.onHotspotClick(item.organId, item.position);
        }
      });

      this.overlayElement.appendChild(pinEl);

      this.hotspots.push({
        ...item,
        domElement: pinEl
      });
    });
  }

  /**
   * Update 2D screen positions based on 3D camera projection
   */
  update() {
    if (!this.visible || this.hotspots.length === 0) return;

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    const tempVec = new THREE.Vector3();

    this.hotspots.forEach(hotspot => {
      tempVec.copy(hotspot.position);
      tempVec.project(this.camera);

      // Check if landmark is in front of camera
      const isBehind = tempVec.z > 1;

      if (isBehind) {
        hotspot.domElement.style.display = 'none';
        return;
      }

      // Convert NDC (-1 to 1) to screen pixels
      const screenX = (tempVec.x * 0.5 + 0.5) * width;
      const screenY = (-tempVec.y * 0.5 + 0.5) * height;

      // Check boundary within viewport
      if (screenX < -50 || screenX > width + 50 || screenY < -50 || screenY > height + 50) {
        hotspot.domElement.style.display = 'none';
        return;
      }

      hotspot.domElement.style.display = 'flex';
      hotspot.domElement.style.transform = `translate3d(${screenX}px, ${screenY}px, 0)`;
    });
  }

  setVisible(visible) {
    this.visible = visible;
    if (this.overlayElement) {
      this.overlayElement.style.display = visible ? 'block' : 'none';
    }
  }
}
