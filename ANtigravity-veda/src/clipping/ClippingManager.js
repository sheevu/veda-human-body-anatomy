import * as THREE from 'three';

/**
 * ClippingManager
 * Controls 3D anatomical cross-section slicing along Sagittal (X),
 * Axial (Y), and Coronal (Z) axes using Three.js localClippingEnabled.
 */
export class ClippingManager {
  constructor(scene, rootAnatomyGroup) {
    this.scene = scene;
    this.rootGroup = rootAnatomyGroup;

    // Normal vectors: slicing planes
    this.planeX = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1.5); // Sagittal
    this.planeY = new THREE.Plane(new THREE.Vector3(0, -1, 0), 2.2); // Axial
    this.planeZ = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1.5); // Coronal

    this.activeAxes = {
      x: false,
      y: false,
      z: false
    };

    this.inverted = {
      x: false,
      y: false,
      z: false
    };

    this.helpers = {
      x: null,
      y: null,
      z: null
    };

    this.helpersVisible = false;
  }

  /**
   * Toggle clipping plane for a specific axis ('x', 'y', or 'z')
   */
  setAxisEnabled(axis, isEnabled) {
    if (this.activeAxes[axis] === undefined) return;
    this.activeAxes[axis] = isEnabled;
    this._updateMaterialClippingPlanes();
    this._updateHelpers();
  }

  /**
   * Set slice position constant for a specific axis
   */
  setAxisConstant(axis, constantValue) {
    const plane = this._getPlane(axis);
    if (!plane) return;
    plane.constant = constantValue;
    if (this.helpers[axis]) {
      this.helpers[axis].updateMatrixWorld();
    }
  }

  /**
   * Invert slicing direction (flip normal)
   */
  invertAxis(axis) {
    const plane = this._getPlane(axis);
    if (!plane) return;
    this.inverted[axis] = !this.inverted[axis];
    plane.normal.negate();
    plane.constant = -plane.constant;
    this._updateHelpers();
  }

  /**
   * Toggle visual wireframe plane helpers
   */
  setHelpersVisible(visible) {
    this.helpersVisible = visible;
    this._updateHelpers();
  }

  _getPlane(axis) {
    if (axis === 'x') return this.planeX;
    if (axis === 'y') return this.planeY;
    if (axis === 'z') return this.planeZ;
    return null;
  }

  getActivePlanes() {
    const planes = [];
    if (this.activeAxes.x) planes.push(this.planeX);
    if (this.activeAxes.y) planes.push(this.planeY);
    if (this.activeAxes.z) planes.push(this.planeZ);
    return planes;
  }

  _updateMaterialClippingPlanes() {
    const planes = this.getActivePlanes();
    this.rootGroup.traverse((child) => {
      if (child.isMesh && child.material) {
        child.material.clippingPlanes = planes.length > 0 ? planes : null;
        child.material.clipShadows = true;
        child.material.needsUpdate = true;
      }
    });
  }

  _updateHelpers() {
    ['x', 'y', 'z'].forEach(axis => {
      const plane = this._getPlane(axis);
      const isEnabled = this.activeAxes[axis] && this.helpersVisible;

      if (isEnabled) {
        if (!this.helpers[axis]) {
          const color = axis === 'x' ? 0xff4d6d : axis === 'y' ? 0x00f5d4 : 0x00bbf9;
          this.helpers[axis] = new THREE.PlaneHelper(plane, 1.2, color);
          this.scene.add(this.helpers[axis]);
        }
        this.helpers[axis].visible = true;
      } else if (this.helpers[axis]) {
        this.helpers[axis].visible = false;
      }
    });
  }

  reset() {
    this.activeAxes.x = false;
    this.activeAxes.y = false;
    this.activeAxes.z = false;
    this.planeX.constant = 1.5;
    this.planeY.constant = 2.2;
    this.planeZ.constant = 1.5;
    this._updateMaterialClippingPlanes();
    this._updateHelpers();
  }
}
