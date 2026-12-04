# ANTIGRAVITY VEDA 3D - Interactive Human Anatomy & Medical Visualization Web Application

A WebGL 3D human body anatomy visualization workstation built with **Three.js**, **HTML5/JavaScript**, and **CSS3 Glassmorphism**. Designed for interactive biomechanical exploration, medical pathology review, and Ayurvedic (Veda) anatomical correlation.

---

## 🌟 Key Functional Architecture & Capabilities

### 1. Scene Setup & Camera
- **WebGLRenderer**: Initialized with high-performance ACESFilmic tone mapping, PCFSoftShadowMap, and `renderer.localClippingEnabled = true` for real-time volumetric slicing.
- **Perspective Camera**: Optimized 45° field of view with dynamic distance compensation based on organ bounding sphere radii.
- **Smooth OrbitControls**: Configured with smooth inertia damping (`dampingFactor: 0.05`), distance bounds, and native mobile touch gestures (`ONE: ROTATE`, `TWO: DOLLY_PAN`).
- **Studio 3-Point & Rim Lighting**: High-CRI medical lighting featuring key warm directional light, cool fill light, upward bounce light, and high-intensity cyan rim lighting for organ silhouette definition.

### 2. Local Asset Loading (.OBJ & .MTL Files)
- **Three.js OBJLoader & MTLLoader**: Parses Wavefront `.obj` geometries and companion `.mtl` material libraries.
- **Organized & Labeled Meshes**: All 10 major anatomical systems are loaded as independent, addressable objects:
  - **Heart** (`heart.obj` + `heart.mtl` - Cardiovascular engine)
  - **Brain** (`brain.obj` + `brain.mtl` - Central nervous axis)
  - **Lungs** (`lungs.obj` + `lungs.mtl` - Respiratory lobes)
  - **Liver** (`liver.obj` + `liver.mtl` - Hepatic parenchyma)
  - **Stomach** (`stomach.obj` + `stomach.mtl` - Gastric reservoir)
  - **Kidneys** (`kidneys.obj` + `kidneys.mtl` - Renal filtration pair)
  - **Pancreas** (`pancreas.obj` + `pancreas.mtl` - Endocrine/exocrine gland)
  - **Intestines** (`intestines.obj` + `intestines.mtl` - Digestive tract)
  - **Skeleton** (`skeleton.obj` + `skeleton.mtl` - Articulated osseous framework)
  - **Body Silhouette** (`body.obj` + `body.mtl` - Semi-transparent dermal envelope)
- **BodyParts3D Integration**: Includes direct access to micro-structures from `isa_BP3D_4.0_obj_99` (e.g. `FJ2564` Stomach, `FJ1895` Pancreas, `FJ3145`/`FJ3147` Kidneys, `FJ2816` Caudate Lobe, `FJ1439` Tibialis Anterior, `FJ1654` Anterior Cerebral Artery, `FJ1725` Vertebral Artery, and `FJ2772` Hyoid Bone).

### 3. Interactivity & Raycasting
- **Dynamic Pointer Raycasting**: Targets individual organ meshes on mouse click or touch tap.
- **Mobile Gesture Discrimination**: Differentiates between short taps (<350ms, <12px movement) for selection vs. camera drag/pinch orbits.
- **Selection State & Highlight**: Highlights selected organs with glowing cyan emissive pulses (`#0ea5e9`).
- **Smooth Camera Lerping**: `CameraAnimator` uses cubic ease-in-out interpolation to smoothly glide the camera and focus on the selected organ's center.
- **Interactive Medical Card**: Renders detailed anatomy, clinical pathology, blood supply, autonomic innervation, and Vedic correlation (`Hridaya`, `Mastishka`, `Yakrit`, `Amashaya`, etc.).

### 4. Cross-Section & Slice View Mode
- **Multi-Axis Slicing Planes**: Uses Three.js clipping planes linked to interactive UI sliders:
  - **Sagittal (X-Axis)**: Slices laterally between left and right hemispheres.
  - **Axial / Transverse (Y-Axis)**: Slices superiorly/inferiorly across horizontal planes (viewing chambers of the heart, ventricles of the brain, or renal pyramids).
  - **Coronal (Z-Axis)**: Slices anteriorly/posteriorly.
- **Normal Inversion**: One-click "Invert" buttons to reverse slicing direction.
- **Plane Visualizer Gizmos**: Optional wireframe plane helpers showing the exact slicing boundary.

### 5. Multi-Layer Transparency & "Ghost Mode"
- **Ghost Mode Toggle**: Transitions outer layers (skin silhouette and skeleton) into semi-transparent mode (`opacity: 0.2`, `transparent: true`), allowing deep internal organs to remain brightly visible.
- **Continuous Opacity Slider**: Adjusts outer layer transparency from 0% to 100%.
- **Isolate Organ Mode**: Dims all other organs to 5% ghost opacity while maintaining the selected organ in full focus.
- **Wireframe Mode**: Toggles mesh wireframes for structural inspection.

### 6. Audio Narration & Speech Synthesis
- **Web Speech API (`SpeechSynthesis`)**: Automatically speaks anatomical descriptions and physiological facts upon organ selection.
- **Audio Controls**: Play, Pause, Resume, and Auto-Narrate toggle.
- **Animated Waveform Equalizer**: Visual 5-bar animated audio equalizer responding to live speech states.

### 7. Custom Image Attachment & Dynamic Texture Mapping UI
- **Local Scan Upload**: Drag-and-drop or file upload input for external medical scans (CT, MRI, ultrasound, or photographic textures).
- **Real-Time Texture Binding**: Converts uploaded images via `FileReader` and maps them directly to `material.map` on the selected 3D organ mesh with live updates.
- **Texture Controls**: Adjustable repeat/tiling sliders, roughness, metalness, and "Restore Default Texture".
- **Pre-Scanned References**: Includes pre-scanned reference assets from:
  - `Z-Anatomy` (`z_anatomy_splash.png`, `CheatSheet.png`)
  - `Z-Biomechanics` (`z_biomechanics_splash.png`)
  - `Pinsnap Anatomy References` (`pinsnap_anatomy_1.jpg`, `pinsnap_anatomy_2.jpg`)
  - `Medical Ultrasound Scans` (`heart_scan.png`, `anatomy_isolate.png`)

### 8. Performance & Mobile Optimization
- **Frustum Culling**: Automatically enabled on all meshes with precomputed bounding spheres and bounding boxes.
- **Retina Clamping**: Pixel ratio capped at `Math.min(window.devicePixelRatio, 2)` to protect mobile GPUs.
- **Real-Time Telemetry HUD**: Displays live FPS, triangle counts, and draw calls.

---

## 📂 Project Directory Structure

```
ANtigravity-veda/
├── index.html                   # Master HTML5 interface with Glassmorphism HUD
├── package.json                 # Project configuration and Three.js dependencies
├── vite.config.js               # Vite development and bundle configuration
├── README.md                    # Project documentation
├── assets/
│   ├── models/
│   │   ├── obj/                 # Standard .obj and .mtl files for all 10 organs
│   │   │   ├── heart.obj / heart.mtl
│   │   │   ├── brain.obj / brain.mtl
│   │   │   ├── lungs.obj / lungs.mtl
│   │   │   ├── liver.obj / liver.mtl
│   │   │   ├── stomach.obj / stomach.mtl
│   │   │   ├── kidneys.obj / kidneys.mtl
│   │   │   ├── pancreas.obj / pancreas.mtl
│   │   │   ├── intestines.obj / intestines.mtl
│   │   │   ├── skeleton.obj / skeleton.mtl
│   │   │   └── body.obj / body.mtl
│   │   └── bp3d/                # High-res micro-anatomy models from BodyParts3D 4.0
│   │       ├── FJ2564.obj (Stomach)
│   │       ├── FJ1895.obj (Pancreas)
│   │       ├── FJ3145.obj & FJ3147.obj (Kidneys)
│   │       ├── FJ2816.obj (Caudate lobe of liver)
│   │       ├── FJ1439.obj (Tibialis anterior)
│   │       ├── FJ1654.obj (Anterior cerebral artery)
│   │       ├── FJ1725.obj (Vertebral artery)
│   │       └── FJ2772.obj (Hyoid bone)
│   └── references/              # Scanned images from Z-Anatomy, Biomechanics, & scans
│       ├── CheatSheet.png
│       ├── z_anatomy_splash.png
│       ├── z_biomechanics_splash.png
│       ├── pinsnap_anatomy_1.jpg
│       ├── pinsnap_anatomy_2.jpg
│       ├── theme_aesthetic.jpg
│       ├── heart_scan.png
│       └── anatomy_isolate.png
└── src/
    ├── main.js                  # Master application orchestrator
    ├── audio/
    │   └── SpeechNarration.js   # Web Speech API narration controller
    ├── clipping/
    │   └── ClippingManager.js   # 3-axis clipping plane & cross-section manager
    ├── data/
    │   └── MedicalCatalog.js    # Anatomical, clinical, and Vedic medical encyclopedia
    ├── interaction/
    │   ├── OrganSelector.js     # Selection states, Ghost Mode, and organ isolation
    │   └── RaycasterController.js# Mouse/touch raycaster with drag discrimination
    ├── loaders/
    │   ├── ModelLoader.js       # OBJLoader & MTLLoader manager
    │   └── TextureManager.js    # Procedural organ textures & custom upload binder
    ├── scene/
    │   ├── CameraAnimator.js    # Smooth cubic ease-in-out camera focus transitions
    │   └── SceneManager.js      # WebGLRenderer, studio lighting, OrbitControls
    └── styles/
        └── app.css              # Dark medical glassmorphism styling
```

---

## 🚀 How to Run the Application

You can start the development server using **Vite** or any modern static server:

```powershell
# From the project directory:
cd "D:\CODEX2025-2026\RAHUL-SIR\VEDA-shield Sept 2026\ANtigravity-veda"

# Start with Vite:
npx vite --port 5174
```

Then open your browser to `http://localhost:5174`.
