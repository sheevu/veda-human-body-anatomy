import * as THREE from 'three';

/**
 * RaycasterController
 * Manages pointer raycasting, hover highlights, and tap-vs-drag gesture discrimination
 * for both desktop and mobile devices.
 */
export class RaycasterController {
  constructor(camera, scene, domElement, onSelectCallback, onHoverCallback) {
    this.camera = camera;
    this.scene = scene;
    this.domElement = domElement;
    this.onSelect = onSelectCallback;
    this.onHover = onHoverCallback;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    // Touch gesture tracking for clean mobile tap discrimination
    this.touchStartTime = 0;
    this.touchStartX = 0;
    this.touchStartY = 0;
    this.isDragging = false;
    this.dragThreshold = 12; // px

    this.hoveredObject = null;
    this.enabled = true;

    this._bindEvents();
  }

  _bindEvents() {
    this.domElement.addEventListener('pointerdown', this._onPointerDown.bind(this));
    this.domElement.addEventListener('pointermove', this._onPointerMove.bind(this));
    this.domElement.addEventListener('pointerup', this._onPointerUp.bind(this));
  }

  _getPointerPos(event) {
    const rect = this.domElement.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
      y: -((event.clientY - rect.top) / rect.height) * 2 + 1
    };
  }

  _onPointerDown(event) {
    this.touchStartTime = performance.now();
    this.touchStartX = event.clientX;
    this.touchStartY = event.clientY;
    this.isDragging = false;
  }

  _onPointerMove(event) {
    const dx = Math.abs(event.clientX - this.touchStartX);
    const dy = Math.abs(event.clientY - this.touchStartY);
    if (dx > this.dragThreshold || dy > this.dragThreshold) {
      this.isDragging = true;
    }

    // Only do hover raycast on mouse (not touch)
    if (event.pointerType === 'mouse' && this.enabled) {
      const pos = this._getPointerPos(event);
      this.pointer.set(pos.x, pos.y);
      this._checkHover();
    }
  }

  _onPointerUp(event) {
    const elapsed = performance.now() - this.touchStartTime;
    const dx = Math.abs(event.clientX - this.touchStartX);
    const dy = Math.abs(event.clientY - this.touchStartY);

    // If tap was short and didn't move significantly, it is an intentional selection tap
    if (elapsed < 350 && dx < this.dragThreshold && dy < this.dragThreshold && this.enabled) {
      const pos = this._getPointerPos(event);
      this.pointer.set(pos.x, pos.y);
      this._performSelection();
    }
  }

  _checkHover() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const intersects = this._raycastFiltered();

    if (intersects.length > 0) {
      const hit = intersects[0].object;
      this.domElement.style.cursor = 'pointer';

      if (this.hoveredObject !== hit) {
        this.hoveredObject = hit;
        if (this.onHover) this.onHover(hit);
      }
    } else {
      this.domElement.style.cursor = 'default';
      if (this.hoveredObject) {
        this.hoveredObject = null;
        if (this.onHover) this.onHover(null);
      }
    }
  }

  _performSelection() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const intersects = this._raycastFiltered();

    if (intersects.length > 0) {
      const hit = intersects[0].object;
      if (this.onSelect) this.onSelect(hit);
    } else {
      // Clicked on empty space
      if (this.onSelect) this.onSelect(null);
    }
  }

  /**
   * Filter raycast intersects: if skin silhouette or outer layer is transparent,
   * prioritize deeper internal organs first
   */
  _raycastFiltered() {
    const intersects = this.raycaster.intersectObjects(this.scene.children, true);
    if (intersects.length === 0) return [];

    // Filter out invisible, non-mesh, floor/pedestal objects
    const valid = intersects.filter(i => {
      const obj = i.object;
      if (!obj.isMesh || !obj.visible) return false;
      // Skip background floor/pedestal
      if (obj.geometry?.type === 'CylinderGeometry' || obj.geometry?.type === 'RingGeometry') return false;
      return true;
    });

    if (valid.length === 0) return [];

    // If first hit is the outer body silhouette and it is semi-transparent,
    // check if there is an internal organ directly underneath
    const first = valid[0];
    if (first.object.userData?.isBodySilhouette && valid.length > 1) {
      const internalHit = valid.find(i => !i.object.userData?.isBodySilhouette);
      if (internalHit) return [internalHit];
    }

    return valid;
  }
}
