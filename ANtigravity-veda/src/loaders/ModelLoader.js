import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { ORGAN_CATALOG, BP3D_PARTS } from '../data/MedicalCatalog.js';

/**
 * ModelLoader
 * Loads .obj and .mtl anatomical models using Three.js OBJLoader and MTLLoader.
 * Groups and labels each mesh individually, configures materials,
 * applies procedural textures, and enables frustum culling.
 */
export class ModelLoader {
  constructor(textureManager) {
    this.textureManager = textureManager;
    this.objLoader = new OBJLoader();
    this.mtlLoader = new MTLLoader();
    this.loadedOrgans = new Map(); // id -> THREE.Group or Mesh
    this.bp3dLoaded = new Map();
    this.rootAnatomyGroup = new THREE.Group();
    this.rootAnatomyGroup.name = 'HumanAnatomyRoot';
  }

  /**
   * Load all core anatomical organ OBJ models
   * @param {Function} onProgress (percent, currentOrganName)
   * @returns {Promise<THREE.Group>}
   */
  async loadAllOrgans(onProgress) {
    const organIds = Object.keys(ORGAN_CATALOG);
    let loadedCount = 0;
    const total = organIds.length;

    for (const organId of organIds) {
      const meta = ORGAN_CATALOG[organId];
      if (onProgress) {
        onProgress((loadedCount / total) * 100, `Loading ${meta.name}...`);
      }

      try {
        const organGroup = await this.loadOrganModel(organId, meta);
        this.loadedOrgans.set(organId, organGroup);
        this.rootAnatomyGroup.add(organGroup);
      } catch (err) {
        console.warn(`Fallback: Failed to load ${organId}.obj:`, err);
      }
      loadedCount++;
    }

    if (onProgress) {
      onProgress(100, 'Anatomical model initialization complete');
    }

    // Auto-center root anatomy if necessary
    this._autoCenterRoot();
    return this.rootAnatomyGroup;
  }

  /**
   * Load an individual organ .obj file with .mtl material
   * @param {string} organId
   * @param {Object} meta
   * @returns {Promise<THREE.Group>}
   */
  loadOrganModel(organId, meta) {
    return new Promise((resolve, reject) => {
      const basePath = meta.objFile.substring(0, meta.objFile.lastIndexOf('/') + 1);
      const objFileName = meta.objFile.substring(meta.objFile.lastIndexOf('/') + 1);
      const mtlFileName = meta.mtlFile ? meta.mtlFile.substring(meta.mtlFile.lastIndexOf('/') + 1) : null;

      const finishMesh = (object) => {
        object.name = organId;
        object.userData = {
          id: organId,
          name: meta.name,
          latinName: meta.latinName,
          sanskritName: meta.sanskritName,
          system: meta.system,
          category: meta.category,
          defaultColor: meta.defaultColor,
          opacity: meta.opacity !== undefined ? meta.opacity : 1.0,
          isBodySilhouette: organId === 'body',
          isSkeleton: organId === 'skeleton'
        };

        const texture = organId !== 'body' ? this.textureManager.getAnatomicalTexture(organId) : null;
        const normalMap = organId !== 'body' ? this.textureManager.getAnatomicalNormalMap(organId) : null;

        object.traverse((child) => {
          if (child.isMesh) {
            child.name = organId;
            child.userData = object.userData;
            child.castShadow = organId !== 'body';
            child.receiveShadow = true;
            child.frustumCulled = true;

            // Compute normals and bounds
            if (child.geometry) {
              child.geometry.computeVertexNormals();
              child.geometry.computeBoundingBox();
              child.geometry.computeBoundingSphere();
            }

            // High-fidelity standard material
            const mat = new THREE.MeshStandardMaterial({
              color: new THREE.Color(meta.defaultColor),
              roughness: meta.roughness !== undefined ? meta.roughness : 0.45,
              metalness: meta.metalness !== undefined ? meta.metalness : 0.08,
              map: texture || null,
              normalMap: normalMap || null,
              normalScale: new THREE.Vector2(0.25, 0.25),
              transparent: meta.transparent || false,
              opacity: meta.opacity !== undefined ? meta.opacity : 1.0,
              side: THREE.DoubleSide,
              depthWrite: !meta.transparent
            });

            child.material = mat;
            child.userData.originalMaterial = mat.clone();
          }
        });

        resolve(object);
      };

      if (mtlFileName) {
        this.mtlLoader.setPath(basePath);
        this.mtlLoader.load(
          mtlFileName,
          (materials) => {
            materials.preload();
            this.objLoader.setMaterials(materials);
            this.objLoader.setPath(basePath);
            this.objLoader.load(objFileName, finishMesh, undefined, reject);
          },
          undefined,
          () => {
            // If MTL fails, fallback to loading OBJ directly
            this.objLoader.setMaterials(null);
            this.objLoader.setPath(basePath);
            this.objLoader.load(objFileName, finishMesh, undefined, reject);
          }
        );
      } else {
        this.objLoader.setPath(basePath);
        this.objLoader.load(objFileName, finishMesh, undefined, reject);
      }
    });
  }

  /**
   * Load any specific BodyParts3D OBJ file on demand
   * @param {string} bp3dId e.g. 'FJ2564'
   * @returns {Promise<THREE.Group>}
   */
  async loadBP3DPart(bp3dId) {
    if (this.bp3dLoaded.has(bp3dId)) {
      const existing = this.bp3dLoaded.get(bp3dId);
      existing.visible = true;
      return existing;
    }

    const partInfo = BP3D_PARTS.find(p => p.id === bp3dId);
    const objPath = partInfo ? partInfo.objFile : `/models/bp3d/${bp3dId}.obj`;

    return new Promise((resolve, reject) => {
      this.objLoader.load(
        objPath,
        (obj) => {
          obj.name = bp3dId;
          obj.userData = {
            id: bp3dId,
            name: partInfo ? partInfo.name : bp3dId,
            category: partInfo ? partInfo.category : 'BP3D Part',
            isBP3D: true
          };

          // Scale & rotate for BodyParts3D mm coordinate orientation
          // BodyParts3D is in mm with Z-up, Three.js is meters with Y-up
          obj.scale.set(0.001, 0.001, 0.001);
          obj.rotation.x = -Math.PI / 2;

          obj.traverse((child) => {
            if (child.isMesh) {
              child.name = bp3dId;
              child.userData = obj.userData;
              child.material = new THREE.MeshStandardMaterial({
                color: new THREE.Color(0x38bdf8),
                roughness: 0.4,
                metalness: 0.1,
                side: THREE.DoubleSide
              });
              if (child.geometry) {
                child.geometry.computeVertexNormals();
              }
            }
          });

          this.bp3dLoaded.set(bp3dId, obj);
          this.rootAnatomyGroup.add(obj);
          resolve(obj);
        },
        undefined,
        reject
      );
    });
  }

  _autoCenterRoot() {
    const box = new THREE.Box3().setFromObject(this.rootAnatomyGroup);
    const center = box.getCenter(new THREE.Vector3());
    // Center around y-axis midpoint
    this.rootAnatomyGroup.position.x = -center.x;
    this.rootAnatomyGroup.position.z = -center.z;
    // Keep feet grounded or torso centered
    this.rootAnatomyGroup.position.y = -center.y + 0.9;
  }
}
