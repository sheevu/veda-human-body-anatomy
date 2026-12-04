import * as THREE from 'three';

/**
 * OrganSelector
 * Manages organ selection highlights, "Ghost Mode" (semi-transparency for outer layers),
 * layer opacity adjustments, and isolation mode.
 */
export class OrganSelector {
  constructor(rootAnatomyGroup) {
    this.rootGroup = rootAnatomyGroup;
    this.selectedOrgan = null;
    this.isGhostMode = false;
    this.isIsolateMode = false;
    this.outerOpacity = 0.2;
    this.highlightColor = new THREE.Color(0x38bdf8); // Glowing neon cyan
  }

  /**
   * Select and highlight an organ object
   * @param {THREE.Object3D} organMeshOrGroup
   */
  select(organMeshOrGroup) {
    if (!organMeshOrGroup) {
      this.clearSelection();
      return null;
    }

    // Find top-level organ group or mesh
    let target = organMeshOrGroup;
    while (target.parent && target.parent !== this.rootGroup) {
      target = target.parent;
    }

    if (this.selectedOrgan === target) {
      return target; // already selected
    }

    this.clearSelection();
    this.selectedOrgan = target;

    // Apply selection highlight
    this.selectedOrgan.traverse((child) => {
      if (child.isMesh && child.material) {
        if (!child.userData.savedEmissive) {
          child.userData.savedEmissive = child.material.emissive ? child.material.emissive.clone() : new THREE.Color(0, 0, 0);
          child.userData.savedEmissiveIntensity = child.material.emissiveIntensity || 0;
        }
        child.material.emissive = new THREE.Color(0x0ea5e9);
        child.material.emissiveIntensity = 0.45;
        child.material.needsUpdate = true;
      }
    });

    if (this.isIsolateMode) {
      this._applyIsolateMode();
    }

    return target;
  }

  /**
   * Clear current selection
   */
  clearSelection() {
    if (!this.selectedOrgan) return;

    this.selectedOrgan.traverse((child) => {
      if (child.isMesh && child.material) {
        if (child.userData.savedEmissive) {
          child.material.emissive.copy(child.userData.savedEmissive);
          child.material.emissiveIntensity = child.userData.savedEmissiveIntensity;
        } else {
          child.material.emissive.set(0, 0, 0);
          child.material.emissiveIntensity = 0;
        }
        child.material.needsUpdate = true;
      }
    });

    this.selectedOrgan = null;

    if (this.isIsolateMode) {
      this._restoreAllOpacities();
    }
  }

  /**
   * Toggle Ghost Mode (makes skin & skeleton semi-transparent)
   * @param {boolean} enable
   */
  setGhostMode(enable) {
    this.isGhostMode = enable;
    this._updateGhostMode();
  }

  /**
   * Set outer layers (skin silhouette & skeleton) opacity
   * @param {number} opacity 0.0 to 1.0
   */
  setOuterOpacity(opacity) {
    this.outerOpacity = opacity;
    if (this.isGhostMode) {
      this._updateGhostMode();
    }
  }

  _updateGhostMode() {
    this.rootGroup.traverse((child) => {
      if (child.isMesh && (child.userData.isBodySilhouette || child.userData.isSkeleton)) {
        if (this.isGhostMode) {
          child.material.transparent = true;
          child.material.opacity = child.userData.isBodySilhouette ? Math.min(this.outerOpacity, 0.3) : this.outerOpacity;
          child.material.depthWrite = false;
        } else {
          // Restore original
          child.material.transparent = child.userData.isBodySilhouette;
          child.material.opacity = child.userData.opacity !== undefined ? child.userData.opacity : 1.0;
          child.material.depthWrite = !child.userData.isBodySilhouette;
        }
        child.material.needsUpdate = true;
      }
    });
  }

  /**
   * Toggle Isolate Mode (fades everything except selected organ)
   * @param {boolean} enable
   */
  setIsolateMode(enable) {
    this.isIsolateMode = enable;
    if (this.isIsolateMode && this.selectedOrgan) {
      this._applyIsolateMode();
    } else {
      this._restoreAllOpacities();
    }
  }

  _applyIsolateMode() {
    if (!this.selectedOrgan) return;

    this.rootGroup.children.forEach((organGroup) => {
      const isTarget = (organGroup === this.selectedOrgan);
      organGroup.traverse((child) => {
        if (child.isMesh && child.material) {
          if (!isTarget) {
            child.material.transparent = true;
            child.material.opacity = 0.05;
            child.material.depthWrite = false;
          } else {
            child.material.transparent = child.userData.isBodySilhouette;
            child.material.opacity = 1.0;
            child.material.depthWrite = true;
          }
          child.material.needsUpdate = true;
        }
      });
    });
  }

  _restoreAllOpacities() {
    this.rootGroup.children.forEach((organGroup) => {
      organGroup.traverse((child) => {
        if (child.isMesh && child.material) {
          if (child.userData.isBodySilhouette) {
            child.material.transparent = true;
            child.material.opacity = this.isGhostMode ? this.outerOpacity : 0.22;
            child.material.depthWrite = false;
          } else if (child.userData.isSkeleton && this.isGhostMode) {
            child.material.transparent = true;
            child.material.opacity = this.outerOpacity;
            child.material.depthWrite = false;
          } else {
            child.material.transparent = false;
            child.material.opacity = 1.0;
            child.material.depthWrite = true;
          }
          child.material.needsUpdate = true;
        }
      });
    });
  }

  /**
   * Toggle system visibility (e.g. hide skeleton or circulatory)
   */
  setSystemVisible(category, isVisible) {
    this.rootGroup.children.forEach((organGroup) => {
      if (category === 'all' || organGroup.userData.category === category || organGroup.name === category) {
        organGroup.visible = isVisible;
      }
    });
  }

  /**
   * Toggle wireframe mode
   */
  setWireframe(isWireframe) {
    this.rootGroup.traverse((child) => {
      if (child.isMesh && child.material) {
        child.material.wireframe = isWireframe;
        child.material.needsUpdate = true;
      }
    });
  }
}
