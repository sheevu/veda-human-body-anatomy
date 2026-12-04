import * as THREE from 'three';

/**
 * TextureManager
 * Generates procedural realistic biological textures for organs and
 * binds external uploaded medical scans/textures onto 3D organ meshes.
 */
export class TextureManager {
  constructor() {
    this.textureCache = new Map();
    this.customTextures = new Map();
    this.textureLoader = new THREE.TextureLoader();
  }

  /**
   * Get or generate anatomical procedural texture for a specific organ
   * @param {string} organId 
   * @returns {THREE.CanvasTexture}
   */
  getAnatomicalTexture(organId) {
    if (this.textureCache.has(organId)) {
      return this.textureCache.get(organId);
    }

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    switch (organId) {
      case 'heart':
        this._generateCardiacTexture(ctx, 1024, 1024);
        break;
      case 'brain':
        this._generateBrainTexture(ctx, 1024, 1024);
        break;
      case 'lungs':
        this._generateLungTexture(ctx, 1024, 1024);
        break;
      case 'liver':
        this._generateLiverTexture(ctx, 1024, 1024);
        break;
      case 'kidneys':
        this._generateKidneyTexture(ctx, 1024, 1024);
        break;
      case 'stomach':
      case 'pancreas':
      case 'intestines':
        this._generateVisceralTexture(ctx, 1024, 1024, organId);
        break;
      case 'skeleton':
        this._generateBoneTexture(ctx, 1024, 1024);
        break;
      default:
        this._generateGenericTissueTexture(ctx, 1024, 1024);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 2);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;

    this.textureCache.set(organId, texture);
    return texture;
  }

  /**
   * Generate normal map canvas for micro-surface depth
   */
  getAnatomicalNormalMap(organId) {
    const key = `${organId}_normal`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key);
    }

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    // Default neutral normal map (#8080ff) with noise
    ctx.fillStyle = '#8080ff';
    ctx.fillRect(0, 0, 512, 512);

    const imgData = ctx.getImageData(0, 0, 512, 512);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const n = (Math.random() - 0.5) * 24;
      data[i] = Math.min(255, Math.max(0, 128 + n));     // R (X-tangent)
      data[i + 1] = Math.min(255, Math.max(0, 128 + n)); // G (Y-tangent)
      data[i + 2] = 255;                                 // B (Z-normal)
    }
    ctx.putImageData(imgData, 0, 0);

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(4, 4);

    this.textureCache.set(key, texture);
    return texture;
  }

  /**
   * Bind user uploaded image / medical scan to an organ mesh
   * @param {THREE.Mesh} mesh
   * @param {string} dataUrl
   * @param {Object} options { repeat: number, roughness: number, metalness: number }
   */
  bindCustomTexture(mesh, dataUrl, options = {}) {
    return new Promise((resolve, reject) => {
      this.textureLoader.load(
        dataUrl,
        (texture) => {
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.wrapS = THREE.RepeatWrapping;
          texture.wrapT = THREE.RepeatWrapping;
          const rep = options.repeat || 1;
          texture.repeat.set(rep, rep);
          texture.needsUpdate = true;

          mesh.traverse((child) => {
            if (child.isMesh && child.material) {
              // Store original map if not saved
              if (!child.userData.originalMap) {
                child.userData.originalMap = child.material.map;
                child.userData.originalColor = child.material.color ? child.material.color.clone() : null;
              }

              child.material.map = texture;
              if (child.material.color) {
                child.material.color.set('#ffffff'); // clear tint so texture shows accurately
              }
              if (options.roughness !== undefined) child.material.roughness = options.roughness;
              if (options.metalness !== undefined) child.material.metalness = options.metalness;
              child.material.needsUpdate = true;
            }
          });

          this.customTextures.set(mesh.name, texture);
          resolve(texture);
        },
        undefined,
        (err) => reject(err)
      );
    });
  }

  /**
   * Reset organ mesh material map to default
   * @param {THREE.Mesh} mesh
   * @param {string} defaultColorHex
   */
  resetCustomTexture(mesh, defaultColorHex) {
    mesh.traverse((child) => {
      if (child.isMesh && child.material) {
        if (child.userData.originalMap !== undefined) {
          child.material.map = child.userData.originalMap;
        } else {
          child.material.map = this.getAnatomicalTexture(mesh.name);
        }

        if (defaultColorHex && child.material.color) {
          child.material.color.set(defaultColorHex);
        } else if (child.userData.originalColor && child.material.color) {
          child.material.color.copy(child.userData.originalColor);
        }
        child.material.needsUpdate = true;
      }
    });
    this.customTextures.delete(mesh.name);
  }

  /* --- Internal Procedural Generators --- */

  _generateCardiacTexture(ctx, w, h) {
    // Rich myocardium base
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#85161b');
    grad.addColorStop(0.5, '#ab1e24');
    grad.addColorStop(1, '#630e13');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Striated muscle fibers
    ctx.lineWidth = 1.2;
    for (let y = 0; y < h; y += 4) {
      ctx.beginPath();
      ctx.strokeStyle = `rgba(${170 + Math.random()*50}, ${30 + Math.random()*30}, ${35 + Math.random()*30}, 0.25)`;
      ctx.moveTo(0, y + (Math.random() - 0.5) * 3);
      for (let x = 0; x < w; x += 40) {
        ctx.lineTo(x, y + Math.sin(x * 0.05) * 2 + (Math.random() - 0.5) * 2);
      }
      ctx.stroke();
    }

    // Branching coronary micro-vessels
    ctx.strokeStyle = '#3a080a';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 18; i++) {
      let cx = Math.random() * w;
      let cy = Math.random() * h;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let step = 0; step < 8; step++) {
        cx += (Math.random() - 0.4) * 50;
        cy += (Math.random() - 0.2) * 50;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
  }

  _generateBrainTexture(ctx, w, h) {
    // Soft cerebral pink-tan
    ctx.fillStyle = '#f0a8a8';
    ctx.fillRect(0, 0, w, h);

    // Sulci convolutions (curved wavy grooves)
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#c4787d';
    for (let i = 0; i < 45; i++) {
      let x = Math.random() * w;
      let y = Math.random() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let j = 0; j < 6; j++) {
        x += (Math.random() - 0.5) * 80;
        y += (Math.random() - 0.5) * 80;
        ctx.quadraticCurveTo(x + (Math.random()-0.5)*30, y + (Math.random()-0.5)*30, x, y);
      }
      ctx.stroke();
    }

    // Finer capillary networks
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = 'rgba(180, 50, 60, 0.35)';
    for (let k = 0; k < 60; k++) {
      ctx.beginPath();
      let sx = Math.random() * w;
      let sy = Math.random() * h;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (Math.random() - 0.5) * 60, sy + (Math.random() - 0.5) * 60);
      ctx.stroke();
    }
  }

  _generateLungTexture(ctx, w, h) {
    // Spongy alveolar texture
    ctx.fillStyle = '#b86369';
    ctx.fillRect(0, 0, w, h);

    // Alveolar micropores
    for (let i = 0; i < 3500; i++) {
      const rx = Math.random() * w;
      const ry = Math.random() * h;
      const rad = 1.5 + Math.random() * 3.5;
      ctx.fillStyle = Math.random() > 0.4 ? 'rgba(70, 20, 25, 0.2)' : 'rgba(230, 160, 165, 0.25)';
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _generateLiverTexture(ctx, w, h) {
    // Dense hepatic parenchyma
    ctx.fillStyle = '#5c1b18';
    ctx.fillRect(0, 0, w, h);

    // Hepatic lobules (hexagonal grain)
    ctx.fillStyle = 'rgba(120, 40, 35, 0.35)';
    for (let x = 0; x < w; x += 16) {
      for (let y = 0; y < h; y += 16) {
        if (Math.random() > 0.3) {
          ctx.beginPath();
          ctx.arc(x + (Math.random()-0.5)*4, y + (Math.random()-0.5)*4, 4 + Math.random()*3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  _generateKidneyTexture(ctx, w, h) {
    // Renal cortex gradient
    const grad = ctx.createRadialGradient(w/2, h/2, 50, w/2, h/2, w/2);
    grad.addColorStop(0, '#59161a');
    grad.addColorStop(1, '#82242b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Medullary radiating striations
    ctx.strokeStyle = 'rgba(210, 100, 110, 0.25)';
    ctx.lineWidth = 1.5;
    for (let angle = 0; angle < Math.PI * 2; angle += 0.05) {
      ctx.beginPath();
      ctx.moveTo(w/2 + Math.cos(angle)*60, h/2 + Math.sin(angle)*60);
      ctx.lineTo(w/2 + Math.cos(angle)*450, h/2 + Math.sin(angle)*450);
      ctx.stroke();
    }
  }

  _generateVisceralTexture(ctx, w, h, organId) {
    const baseColor = organId === 'pancreas' ? '#bfa043' : organId === 'stomach' ? '#ab5f4b' : '#b05943';
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, w, h);

    // Mucosal fold patterns / rugae
    ctx.strokeStyle = 'rgba(40, 10, 10, 0.2)';
    ctx.lineWidth = 2.5;
    for (let y = 0; y < h; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x < w; x += 30) {
        ctx.lineTo(x, y + Math.sin(x * 0.08) * 8 + (Math.random()-0.5)*4);
      }
      ctx.stroke();
    }
  }

  _generateBoneTexture(ctx, w, h) {
    // Ivory / cortical bone base
    ctx.fillStyle = '#e8e5dc';
    ctx.fillRect(0, 0, w, h);

    // Osteon concentric lamellae & trabeculae micro-cavities
    ctx.fillStyle = 'rgba(160, 150, 135, 0.25)';
    for (let i = 0; i < 1800; i++) {
      const bx = Math.random() * w;
      const by = Math.random() * h;
      ctx.fillRect(bx, by, 1 + Math.random()*2, 2 + Math.random()*4);
    }
  }

  _generateGenericTissueTexture(ctx, w, h) {
    ctx.fillStyle = '#994444';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1000; i++) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
