import * as THREE from 'three';

/**
 * CameraAnimator
 * Smoothly interpolates camera position and OrbitControls target
 * to focus and zoom in on selected organs.
 */
export class CameraAnimator {
  constructor(camera, controls) {
    this.camera = camera;
    this.controls = controls;
    this.isAnimating = false;
    this.defaultPosition = new THREE.Vector3(0, 1.2, 3.2);
    this.defaultTarget = new THREE.Vector3(0, 1.1, 0);
  }

  /**
   * Smoothly focus camera onto an organ object
   * @param {THREE.Object3D} targetObject
   * @param {number} durationMs
   */
  focusOn(targetObject, durationMs = 900) {
    const box = new THREE.Box3().setFromObject(targetObject);
    const center = box.getCenter(new THREE.Vector3());
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    
    // Minimum radius to avoid getting too close to small objects
    const radius = Math.max(sphere.radius, 0.15);
    
    // Compute distance based on camera FOV
    const fov = this.camera.fov * (Math.PI / 180);
    let distance = radius / Math.sin(fov / 2);
    distance = Math.min(Math.max(distance * 1.35, 0.35), 2.2);

    // Camera offset vector preserving current relative viewing angle
    const currentOffset = new THREE.Vector3().subVectors(this.camera.position, this.controls.target).normalize();
    if (currentOffset.lengthSq() === 0) currentOffset.set(0, 0.2, 1).normalize();

    const targetCamPos = new THREE.Vector3().copy(center).addScaledVector(currentOffset, distance);
    // Ensure camera stays above the floor
    targetCamPos.y = Math.max(targetCamPos.y, 0.2);

    this.animateTo(targetCamPos, center, durationMs);
  }

  /**
   * Reset camera to full anatomical body view
   * @param {number} durationMs
   */
  resetView(durationMs = 900) {
    this.animateTo(this.defaultPosition.clone(), this.defaultTarget.clone(), durationMs);
  }

  /**
   * Interpolate camera and controls target
   */
  animateTo(targetPos, targetLookAt, durationMs = 900) {
    const startPos = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    const startTime = performance.now();

    this.isAnimating = true;

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      
      // Smooth cubic ease-in-out
      const ease = progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      this.camera.position.lerpVectors(startPos, targetPos, ease);
      this.controls.target.lerpVectors(startTarget, targetLookAt, ease);
      this.controls.update();

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        this.camera.position.copy(targetPos);
        this.controls.target.copy(targetLookAt);
        this.controls.update();
        this.isAnimating = false;
      }
    };

    requestAnimationFrame(animate);
  }
}
