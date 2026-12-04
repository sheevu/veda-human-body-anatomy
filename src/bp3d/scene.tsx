import { useEffect, useRef } from 'react';
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createExplosionLayout } from './explosion-layout';
import { decodeModelResponse } from './model-download';
import { PointerTap } from './pointer-tap';
import { SYSTEMS, type Atlas, type SceneState } from './anatomy';

interface Props {
  atlas: Atlas;
  state: SceneState;
  onSelect: (id: string) => void;
  onProgress: (n: number) => void;
  onError: (s: string) => void;
}

export default function AnatomyScene({ atlas, state, onSelect, onProgress, onError }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(state);
  const select = useRef(onSelect);
  const progressRef = useRef(onProgress);
  const errorRef = useRef(onError);
  latest.current = state;
  select.current = onSelect;
  progressRef.current = onProgress;
  errorRef.current = onError;

  useEffect(() => {
    const el = host.current!;
    let disposed = false, frame = 0, dirty = true, ready = false;
    let lastView = 'three-quarter', lastReset = 0, lastIsolate = '', layoutKey = '', amount = 0;
    let lastZoomDelta = 0, lastFocusTimestamp = 0;
    let lastState: SceneState | null = null;
    const abort = new AbortController();

    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance'
      });
    } catch {
      errorRef.current('This browser could not start the 3D viewer. Please verify WebGL is enabled.');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor('#10171d');
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    el.appendChild(renderer.domElement);
    renderer.domElement.setAttribute(
      'aria-label',
      'Interactive human anatomy. Drag to orbit, scroll to zoom, click to inspect.'
    );

    const scene = new T.Scene();
    // 32-degree FOV for sharper, zoomed-in architectural & anatomical focus
    const camera = new T.PerspectiveCamera(32, 1, 0.01, 50);
    const controls = new OrbitControls(camera, renderer.domElement);

    // Initial focused position: centered around chest/torso at Y=0.90, zoomed in close
    const baseTarget = new T.Vector3(0, 0.90, 0);
    const initDir = new T.Vector3(0.48, 0.10, 1.25).normalize();
    controls.target.copy(baseTarget);
    camera.position.copy(baseTarget).addScaledVector(initDir, 2.4);

    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.04;
    controls.maxDistance = 7.0;
    controls.zoomSpeed = 1.2;
    controls.maxPolarAngle = Math.PI * 0.96;

    let isCameraAnimating = false;
    const camTargetPos = new T.Vector3().copy(camera.position);
    const camTargetLookAt = new T.Vector3().copy(controls.target);

    controls.addEventListener('start', () => {
      // User manual touch/drag interrupts any automated camera transition
      isCameraAnimating = false;
    });
    controls.addEventListener('change', () => {
      dirty = true;
    });

    const pmrem = new T.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04);
    scene.environment = env.texture;
    room.dispose();
    pmrem.dispose();

    scene.add(new T.HemisphereLight(0xffffff, 0x5a636e, 1.15));
    const key = new T.DirectionalLight(0xfffaf4, 2.5);
    key.position.set(-2, 4, 3);
    scene.add(key);

    const rim = new T.DirectionalLight(0xa5c5e8, 1.8);
    rim.position.set(2, 2, -3);
    scene.add(rim);

    // Ground platform subtle disc at feet base
    const platform = new T.Mesh(
      new T.CylinderGeometry(0.72, 0.75, 0.03, 64),
      new T.MeshStandardMaterial({ color: 0x16222b, metalness: 0.15, roughness: 0.8 })
    );
    platform.position.y = -0.016;
    scene.add(platform);

    const ring = new T.Mesh(
      new T.RingGeometry(0.66, 0.665, 96),
      new T.MeshBasicMaterial({ color: 0x3d596e, transparent: true, opacity: 0.5, side: T.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.002;
    scene.add(ring);

    // Dynamic state textures
    const width = T.MathUtils.ceilPowerOfTwo(atlas.parts.length);
    const data = new Float32Array(width * 4);
    const partTexture = new T.DataTexture(data, width, 1, T.RGBAFormat, T.FloatType);
    partTexture.needsUpdate = true;

    const selectedData = new Uint8Array(width * 4);
    const selectionTexture = new T.DataTexture(selectedData, width, 1);
    selectionTexture.needsUpdate = true;

    const attentionData = new Uint8Array(width * 4);
    const attentionTexture = new T.DataTexture(attentionData, width, 1);
    attentionTexture.needsUpdate = true;

    const materials: T.Material[] = [];
    const geometries: T.BufferGeometry[] = [];
    const pickers: (T.Mesh | undefined)[] = [];
    const centers = atlas.parts.map(
      p => new T.Vector3().fromArray(p.bounds[0]).add(new T.Vector3().fromArray(p.bounds[1])).multiplyScalar(0.5)
    );
    const offsets: T.Vector3[] = [];
    const bounds = atlas.parts.map(
      p => new T.Box3(new T.Vector3().fromArray(p.bounds[0]), new T.Vector3().fromArray(p.bounds[1]))
    );
    const partIndexMap = new Map<string, number>(atlas.parts.map((p, i) => [p.id, i]));

    let packingWidth = 1, packingHeight = 1;

    // Hover tooltip element
    const hover = document.createElement('div');
    hover.className = 'part-hover';
    hover.setAttribute('role', 'tooltip');
    hover.hidden = true;
    el.appendChild(hover);

    type Target = { index: number; x: number; y: number; left: number; right: number; top: number; bottom: number };
    let targets: Target[] = [];

    const findTarget = (x: number, y: number, radius: number) => {
      let best = -1, score = Infinity;
      for (const t of targets) {
        const dx = Math.max(t.left - x, 0, x - t.right);
        const dy = Math.max(t.top - y, 0, y - t.bottom);
        const distance = Math.hypot(dx, dy);
        if (distance > radius) continue;
        const candidate = distance + Math.hypot(t.x - x, t.y - y) * 0.025;
        if (candidate < score) {
          score = candidate;
          best = t.index;
        }
      }
      return best;
    };

    const materialFor = (system: string) => {
      const sysDef = SYSTEMS.find(s => s.id === system);
      const m = new T.MeshStandardMaterial({
        color: sysDef?.color ?? '#aebbb8',
        metalness: 0.08,
        roughness: 0.53,
        side: T.DoubleSide,
        transparent: system === 'integumentary',
        opacity: system === 'integumentary' ? 0.12 : 1,
        depthWrite: system !== 'integumentary'
      });

      m.onBeforeCompile = shader => {
        shader.uniforms.partState = { value: partTexture };
        shader.uniforms.selectionState = { value: selectionTexture };
        shader.uniforms.attentionState = { value: attentionTexture };
        shader.uniforms.stateWidth = { value: width };

        shader.vertexShader =
          'attribute float partIndex;\n' +
          'uniform sampler2D partState;\n' +
          'uniform sampler2D selectionState;\n' +
          'uniform sampler2D attentionState;\n' +
          'uniform float stateWidth;\n' +
          'varying float partVisible;\n' +
          'varying float partSelected;\n' +
          'varying float partAttention;\n' +
          shader.vertexShader;

        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n' +
          'vec2 stateUv = vec2((partIndex + 0.5) / stateWidth, 0.5);\n' +
          'vec4 state = texture2D(partState, stateUv);\n' +
          'transformed += state.xyz;\n' +
          'partVisible = state.w;\n' +
          'partSelected = texture2D(selectionState, stateUv).r;\n' +
          'partAttention = texture2D(attentionState, stateUv).r;\n'
        );

        shader.fragmentShader =
          'varying float partVisible;\n' +
          'varying float partSelected;\n' +
          'varying float partAttention;\n' +
          shader.fragmentShader;

        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\n' +
          'if (partVisible < 0.5) discard;'
        );

        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\n' +
          'if (partAttention > 0.5) {\n' +
          '  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.96, 0.55, 0.32), 0.85);\n' +
          '}\n' +
          'if (partSelected > 0.5) {\n' +
          '  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.98, 0.82, 0.40), 0.90);\n' +
          '}\n'
        );
      };

      materials.push(m);
      return m;
    };

    const mats = new Map(SYSTEMS.map(s => [s.id, materialFor(s.id)]));
    let loaded = 0;
    const allSystemGeometries = new Map<string, T.BufferGeometry[]>();

    const loadChunk = async (ci: number) => {
      const chunk = atlas.chunks[ci];
      // Fetch raw .bin chunk for ultra-fast local decoding
      const url = chunk.url.replace('/models/', '/models/bp3d/');
      const response = await fetch(url, { signal: abort.signal });
      const buffer = await decodeModelResponse(response, chunk.bytes, false);
      if (disposed) return;

      atlas.parts.forEach((p, i) => {
        if (p.chunk !== ci) return;
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(buffer, p.positions, p.vertexCount * 3), 3));
        g.setAttribute('normal', new T.BufferAttribute(new Int16Array(buffer, p.normals, p.vertexCount * 3), 3, true));
        g.setIndex(new T.BufferAttribute(new Uint32Array(buffer, p.indices, p.indexCount), 1));
        g.boundingBox = bounds[i].clone();

        // Analytical bounding sphere without looping through vertices
        const c = centers[i];
        const r = c.distanceTo(new T.Vector3(p.bounds[1][0], p.bounds[1][1], p.bounds[1][2]));
        g.boundingSphere = new T.Sphere(c, r);

        const pick = new T.Mesh(g);
        pick.matrixAutoUpdate = false;
        pickers[i] = pick;
        geometries.push(g);
        g.setAttribute('partIndex', new T.BufferAttribute(new Float32Array(p.vertexCount).fill(i), 1));

        const allList = allSystemGeometries.get(p.system) ?? [];
        allList.push(g);
        allSystemGeometries.set(p.system, allList);
      });

      loaded++;
      progressRef.current(Math.round((loaded / atlas.chunks.length) * 100));
    };

    // Load all chunks concurrently and merge systems once at the end
    (async () => {
      try {
        let cursor = 0;
        await Promise.all(
          Array.from({ length: 4 }, async () => {
            while (cursor < atlas.chunks.length) {
              const i = cursor++;
              await loadChunk(i);
            }
          })
        );

        if (!disposed) {
          // Merge once per system into 15 high-performance meshes
          allSystemGeometries.forEach((gs, system) => {
            const consolidated = mergeGeometries(gs, false);
            if (consolidated) {
              geometries.push(consolidated);
              const mesh = new T.Mesh(consolidated, mats.get(system as never));
              mesh.frustumCulled = false;
              scene.add(mesh);
            }
          });

          lastState = null;
          ready = true;
          dirty = true;
        }
      } catch (e) {
        if (!disposed) errorRef.current(e instanceof Error ? e.message : 'Could not load the anatomy assets.');
      }
    })();

    // Camera framing function: focused and zoomed in on the human figure
    const fit = (view: string, extent = 0, smooth = true) => {
      const mobile = el.clientWidth < 768;
      // Focused zoom distances: 2.35 desktop, 2.65 mobile (fills screen with body details)
      const normalDistance = mobile ? 2.65 : 2.35;
      const reservedHeight = mobile ? 220 : 160;
      const availableAspect = Math.max(0.35, (el.clientWidth - (mobile ? 40 : 320)) / Math.max(160, el.clientHeight - reservedHeight));
      const atlasDistance =
        (Math.max(packingHeight, packingWidth / availableAspect) / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)))) *
        (el.clientHeight / Math.max(160, el.clientHeight - reservedHeight)) *
        1.02;
      const distance = T.MathUtils.lerp(normalDistance, Math.max(0.2, atlasDistance), extent);
      if (extent > 0.8) view = 'front';

      const direction =
        view === 'front'
          ? new T.Vector3(0, 0.02, 1)
          : view === 'back'
          ? new T.Vector3(0, 0.02, -1)
          : view === 'side'
          ? new T.Vector3(1, 0.02, 0)
          : new T.Vector3(0.48, 0.10, 1.25).normalize();

      // Center on upper torso & vital organs (Y=0.90) instead of pelvis (Y=0.68)
      const targetY = extent > 0.1 || mobile ? 0.86 : 0.90;
      const targetX = extent > 0.1 && el.clientWidth > 767 ? -packingWidth * 0.12 : 0;
      camTargetLookAt.set(targetX, targetY, 0);
      camTargetPos.copy(camTargetLookAt).addScaledVector(direction, distance);

      if (smooth) {
        isCameraAnimating = true;
      } else {
        controls.target.copy(camTargetLookAt);
        camera.position.copy(camTargetPos);
        controls.update();
      }
      dirty = true;
    };

    // Zoom camera directly onto specific selected structure(s)
    const focusSelectedParts = (partIds: string[]) => {
      if (!partIds.length) {
        fit(latest.current.view, amount, true);
        return;
      }

      const box = new T.Box3();
      let count = 0;
      partIds.forEach(id => {
        const idx = partIndexMap.get(id);
        if (idx !== undefined) {
          box.union(bounds[idx]);
          count++;
        }
      });

      if (count === 0 || box.isEmpty()) return;

      const center = box.getCenter(new T.Vector3());
      const size = box.getSize(new T.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z, 0.10);

      // Sized comfortably so organ is clearly visible in anatomical context
      const focusDist = Math.max(0.55, Math.min(2.0, maxDim * 3.2));
      const currentDir = new T.Vector3().subVectors(camera.position, controls.target).normalize();
      if (currentDir.lengthSq() < 0.1) currentDir.set(0.35, 0.1, 1).normalize();

      camTargetLookAt.copy(center);
      camTargetPos.copy(center).addScaledVector(currentDir, focusDist);
      isCameraAnimating = true;
      dirty = true;
    };

    // Relative zoom adjustments (+/- HUD buttons)
    const zoomBy = (factor: number) => {
      const dir = new T.Vector3().subVectors(camera.position, controls.target);
      const newLen = Math.max(controls.minDistance, Math.min(controls.maxDistance, dir.length() * factor));
      camTargetPos.copy(controls.target).addScaledVector(dir.normalize(), newLen);
      camTargetLookAt.copy(controls.target);
      isCameraAnimating = true;
      dirty = true;
    };

    const resize = () => {
      layoutKey = '';
      lastState = null;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, el.clientWidth < 768 || el.clientHeight < 600 ? 1.5 : 1.75));
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
      fit(latest.current.view, amount, false);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(el);

    const raycaster = new T.Raycaster();
    const pointer = new T.Vector2();
    const tap = new PointerTap();
    const worldBox = new T.Box3();
    const hitPoint = new T.Vector3();

    const down = (e: PointerEvent) => {
      hover.hidden = true;
      tap.down(e.pointerId, e.clientX, e.clientY, e.pointerType === 'touch' ? 12 : 5);
    };

    const move = (e: PointerEvent) => {
      tap.move(e.pointerId, e.clientX, e.clientY);
      if (e.buttons || amount < 0.5 || e.pointerType === 'touch') {
        hover.hidden = true;
        return;
      }
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      const index = findTarget(x, y, 12);
      hover.hidden = index < 0;
      renderer.domElement.style.cursor = index < 0 ? 'grab' : 'pointer';
      if (index >= 0) {
        hover.textContent = atlas.parts[index].name;
        hover.style.left = `${Math.max(8, Math.min(x + 14, el.clientWidth - 260))}px`;
        hover.style.top = `${Math.max(8, Math.min(y + 18, el.clientHeight - 55))}px`;
      }
    };

    const cancel = (e: PointerEvent) => tap.cancel(e.pointerId);

    // Optimized raycaster picking: spatial early exit
    const up = (e: PointerEvent) => {
      const validTap = tap.up(e.pointerId, e.clientX, e.clientY);
      if (!validTap || !ready) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);

      let nearest = Infinity, found = -1;
      const hasSolid = atlas.parts.some((p, i) => p.system !== 'integumentary' && data[i * 4 + 3] > 0.5);

      const candidates: { index: number; boxDist: number; offset: T.Vector3 }[] = [];
      const ease = amount * amount * (3 - 2 * amount);

      for (let i = 0; i < pickers.length; i++) {
        const mesh = pickers[i];
        if (!mesh || data[i * 4 + 3] < 0.5 || (hasSolid && atlas.parts[i].system === 'integumentary')) continue;

        const off = offsets[i] ? offsets[i].clone().multiplyScalar(ease) : new T.Vector3();
        worldBox.copy(bounds[i]).translate(off);

        if (raycaster.ray.intersectBox(worldBox, hitPoint)) {
          candidates.push({
            index: i,
            boxDist: hitPoint.distanceTo(raycaster.ray.origin),
            offset: off
          });
        }
      }

      // Sort candidate boxes ascending: nearest box tested first
      candidates.sort((a, b) => a.boxDist - b.boxDist);

      for (const cand of candidates) {
        if (cand.boxDist >= nearest) break;

        const mesh = pickers[cand.index]!;
        mesh.position.copy(cand.offset);
        mesh.updateMatrixWorld();

        const hits = raycaster.intersectObject(mesh, false);
        mesh.position.set(0, 0, 0);

        if (hits[0] && hits[0].distance < nearest) {
          nearest = hits[0].distance;
          found = cand.index;
        }
      }

      if (found < 0 && amount > 0.45) {
        found = findTarget(e.clientX - rect.left, e.clientY - rect.top, e.pointerType === 'touch' ? 24 : 16);
      }
      if (found >= 0) {
        hover.hidden = true;
        select.current(atlas.parts[found].id);
      }
    };

    renderer.domElement.addEventListener('pointerdown', down);
    renderer.domElement.addEventListener('pointermove', move);
    renderer.domElement.addEventListener('pointerup', up);
    renderer.domElement.addEventListener('pointercancel', cancel);

    const clock = new T.Clock();
    let lastExtent = -1;

    const updateTargets = (ease: number) => {
      targets = [];
      const widthHalf = el.clientWidth / 2, heightHalf = el.clientHeight / 2;
      const pos = new T.Vector3();
      atlas.parts.forEach((p, i) => {
        if (data[i * 4 + 3] < 0.5) return;
        pos.copy(centers[i]).addScaledVector(offsets[i] || new T.Vector3(), ease);
        pos.project(camera);
        if (pos.z > 1) return;
        const x = pos.x * widthHalf + widthHalf;
        const y = -pos.y * heightHalf + heightHalf;
        const w = ((p.bounds[1][0] - p.bounds[0][0]) * widthHalf) / 2;
        const h = ((p.bounds[1][1] - p.bounds[0][1]) * heightHalf) / 2;
        targets.push({ index: i, x, y, left: x - w, right: x + w, top: y - h, bottom: y + h });
      });
    };

    const animate = () => {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const s = latest.current;

      // 1. Detect state changes
      const changed =
        !lastState ||
        lastState.visible.length !== s.visible.length ||
        lastState.selected.length !== s.selected.length ||
        lastState.isolate !== s.isolate ||
        lastState.highlightedIds?.length !== s.highlightedIds?.length ||
        lastState.visible.some((v, idx) => v !== s.visible[idx]) ||
        lastState.selected.some((v, idx) => v !== s.selected[idx]);

      if (changed) {
        const selSet = new Set(s.selected);
        const highSet = new Set(s.highlightedIds || []);
        const hasSolidVisible = atlas.parts.some(
          p => p.system !== 'integumentary' && (s.isolate ? selSet.has(p.id) : s.visible.includes(p.system) || selSet.has(p.id))
        );

        atlas.parts.forEach((p, i) => {
          const isSelected = selSet.has(p.id);
          const isHighlighted = highSet.has(p.id);
          const visible = s.isolate ? isSelected : (s.visible.includes(p.system) || isSelected) && (!hasSolidVisible || p.system !== 'integumentary');
          data[i * 4 + 3] = visible ? 1 : 0;
          selectedData[i * 4] = isSelected ? 255 : 0;
          attentionData[i * 4] = isHighlighted ? 255 : 0;
        });
        partTexture.needsUpdate = true;
        selectionTexture.needsUpdate = true;
        attentionTexture.needsUpdate = true;
        dirty = true;
      }

      // 2. Animate explosion slider
      let explodeAnimating = false;
      if (s.explode !== amount) {
        const diff = s.explode - amount;
        amount += Math.sign(diff) * Math.min(Math.abs(diff), dt * 2.8);
        if (Math.abs(s.explode - amount) < 0.005) amount = s.explode;
        explodeAnimating = true;
        dirty = true;
      }

      // 3. Layout calculation when filters change
      let layoutChanged = false;
      const activeKey = `${s.visible.join(',')}|${s.isolate}|${s.selected.join(',')}|${el.clientWidth < 768}`;
      if (activeKey !== layoutKey) {
        layoutKey = activeKey;
        const visibleParts = atlas.parts.filter((_, i) => data[i * 4 + 3] > 0.5);
        const { cells, width: pw, height: ph } = createExplosionLayout(visibleParts, camera.aspect);
        packingWidth = pw;
        packingHeight = ph;
        atlas.parts.forEach((p, i) => {
          const c = cells.get(p.id);
          offsets[i] = c ? new T.Vector3(c.x - centers[i].x, c.y - centers[i].y, -centers[i].z) : new T.Vector3();
        });
        layoutChanged = true;
        dirty = true;
      }

      // 4. Update explosion offsets ONLY when amount or layout changed
      // CRITICAL: NEVER touch textures simply because camera was moving!
      if (layoutChanged || Math.abs(amount - lastExtent) > 0.001) {
        lastExtent = amount;
        const ease = amount * amount * (3 - 2 * amount);
        atlas.parts.forEach((_, i) => {
          const off = offsets[i] || new T.Vector3();
          data[i * 4] = off.x * ease;
          data[i * 4 + 1] = off.y * ease;
          data[i * 4 + 2] = off.z * ease;
        });
        partTexture.needsUpdate = true;

        if (amount > 0.45) {
          updateTargets(ease);
        }
      }

      // 5. Auto-rotate
      if (s.rotate && amount < 0.4) {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 1.2;
      } else {
        controls.autoRotate = false;
      }

      // 6. View orientation & reset handling
      if (s.view !== lastView || s.reset !== lastReset || String(s.isolate) !== lastIsolate) {
        lastView = s.view;
        lastReset = s.reset;
        const isolateChanged = String(s.isolate) !== lastIsolate;
        lastIsolate = String(s.isolate);

        if (s.isolate && s.selected.length > 0) {
          focusSelectedParts(s.selected);
        } else {
          fit(s.view, amount, !isolateChanged || ready);
        }
      }

      // 7. Zoom delta (+/- HUD buttons)
      if (s.zoomDelta && s.zoomDelta !== lastZoomDelta) {
        const delta = s.zoomDelta - lastZoomDelta;
        lastZoomDelta = s.zoomDelta;
        zoomBy(delta > 0 ? 0.8 : 1.25);
      }

      // 8. Focus button trigger
      if (s.focusTimestamp && s.focusTimestamp !== lastFocusTimestamp) {
        lastFocusTimestamp = s.focusTimestamp;
        if (s.selected.length > 0) {
          focusSelectedParts(s.selected);
        } else {
          fit(s.view, amount, true);
        }
      }

      // 9. Smooth camera transitions
      if (isCameraAnimating) {
        controls.target.lerp(camTargetLookAt, 0.12);
        camera.position.lerp(camTargetPos, 0.12);
        dirty = true;
        if (
          camera.position.distanceTo(camTargetPos) < 0.002 &&
          controls.target.distanceTo(camTargetLookAt) < 0.002
        ) {
          camera.position.copy(camTargetPos);
          controls.target.copy(camTargetLookAt);
          isCameraAnimating = false;
        }
      }

      // 10. Controls update & idle-gated render
      const controlsMoved = controls.update();
      if (dirty || controlsMoved || isCameraAnimating || explodeAnimating || controls.autoRotate) {
        renderer.render(scene, camera);
        dirty = false;
      }
      lastState = s;
    };

    frame = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      abort.abort();
      observer.disconnect();
      renderer.domElement.removeEventListener('pointerdown', down);
      renderer.domElement.removeEventListener('pointermove', move);
      renderer.domElement.removeEventListener('pointerup', up);
      renderer.domElement.removeEventListener('pointercancel', cancel);
      materials.forEach(m => m.dispose());
      geometries.forEach(g => g.dispose());
      partTexture.dispose();
      selectionTexture.dispose();
      attentionTexture.dispose();
      renderer.dispose();
      hover.remove();
      renderer.domElement.remove();
    };
  }, [atlas]);

  return <div ref={host} className="cas-scene" />;
}
