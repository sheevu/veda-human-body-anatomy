import { ORGAN_CATALOG, BP3D_PARTS, SYSTEM_CATEGORIES } from '../data/MedicalCatalog.js';

/**
 * UIManager
 * Controls the HUD telemetry, organ tree sidebar, floating medical cards,
 * search and autocomplete bar, audio playback interface, snapshot export,
 * and clipping slice controls.
 */
export class UIManager {
  constructor(app) {
    this.app = app;
    this.selectedOrganId = null;
    this.activeTab = 'overview';
    this.currentCustomTextureOptions = { repeat: 1, roughness: 0.4, metalness: 0.1 };

    this._cacheElements();
    this._bindEvents();
    this._renderSystemFilters();
    this._renderOrganList('all');
    this._populateBP3DDropdown();
    this._initSearch();
  }

  _cacheElements() {
    this.loadingScreen = document.getElementById('loading-screen');
    this.loadingProgressBar = document.getElementById('loading-progress-bar');
    this.loadingText = document.getElementById('loading-text');

    this.sidebar = document.getElementById('left-sidebar');
    this.systemFiltersContainer = document.getElementById('system-filters');
    this.organListContainer = document.getElementById('organ-list-container');
    this.bp3dSelect = document.getElementById('bp3d-select');

    // Search bar
    this.searchInput = document.getElementById('search-input');
    this.searchResults = document.getElementById('search-results');

    this.medicalCard = document.getElementById('medical-card');
    this.cardOrganName = document.getElementById('card-organ-name');
    this.cardLatin = document.getElementById('card-latin');
    this.cardSanskrit = document.getElementById('card-sanskrit');
    this.cardSystemBadge = document.getElementById('card-system-badge');
    this.btnCloseCard = document.getElementById('btn-close-card');

    this.btnPlayAudio = document.getElementById('btn-play-audio');
    this.audioEqualizer = document.getElementById('audio-equalizer');
    this.btnAutoNarrate = document.getElementById('btn-auto-narrate');

    this.tabButtons = document.querySelectorAll('.card-tab');
    this.tabPanes = document.querySelectorAll('.tab-pane');

    // Medical Tab Content Containers
    this.overviewSummary = document.getElementById('overview-summary');
    this.overviewChambers = document.getElementById('overview-chambers');
    this.functionsList = document.getElementById('functions-list');
    this.pathologyList = document.getElementById('pathology-list');
    this.bloodSupplyText = document.getElementById('blood-supply-text');
    this.innervationText = document.getElementById('innervation-text');
    this.vedaText = document.getElementById('veda-text');

    // Texture Studio in Card
    this.dropZone = document.getElementById('drop-zone');
    this.fileInput = document.getElementById('texture-file-input');
    this.refGallery = document.getElementById('ref-gallery');
    this.sliderRepeat = document.getElementById('slider-texture-repeat');
    this.valRepeat = document.getElementById('val-texture-repeat');
    this.btnResetTexture = document.getElementById('btn-reset-texture');

    // Card Action Buttons
    this.btnFocusOrgan = document.getElementById('btn-focus-organ');
    this.btnIsolateOrgan = document.getElementById('btn-isolate-organ');

    // Top & Bottom Toolbar Buttons
    this.btnGhostMode = document.getElementById('btn-ghost-mode');
    this.btnSliceMode = document.getElementById('btn-slice-mode');
    this.btnWireframe = document.getElementById('btn-wireframe');
    this.btnResetView = document.getElementById('btn-reset-view');
    this.btnToggleSidebar = document.getElementById('btn-toggle-sidebar');
    this.btnToggleHotspots = document.getElementById('btn-toggle-hotspots');
    this.btnTakeSnapshot = document.getElementById('btn-take-snapshot');

    this.sliceDrawer = document.getElementById('slice-drawer');
    this.sliderClipX = document.getElementById('slider-clip-x');
    this.sliderClipY = document.getElementById('slider-clip-y');
    this.sliderClipZ = document.getElementById('slider-clip-z');
    this.toggleClipX = document.getElementById('toggle-clip-x');
    this.toggleClipY = document.getElementById('toggle-clip-y');
    this.toggleClipZ = document.getElementById('toggle-clip-z');
    this.btnInvertX = document.getElementById('btn-invert-x');
    this.btnInvertY = document.getElementById('btn-invert-y');
    this.btnInvertZ = document.getElementById('btn-invert-z');
    this.toggleHelpers = document.getElementById('toggle-clip-helpers');

    this.sliderOuterOpacity = document.getElementById('slider-outer-opacity');
    this.valOuterOpacity = document.getElementById('val-outer-opacity');

    // Telemetry display
    this.statFps = document.getElementById('stat-fps');
    this.statTriangles = document.getElementById('stat-triangles');
    this.statCalls = document.getElementById('stat-calls');
  }

  _bindEvents() {
    // Card close
    this.btnCloseCard?.addEventListener('click', () => {
      this.closeMedicalCard();
      this.app.organSelector.clearSelection();
    });

    // Card Tabs
    this.tabButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tab = e.target.getAttribute('data-tab');
        this.switchTab(tab);
      });
    });

    // Audio Play/Pause
    this.btnPlayAudio?.addEventListener('click', () => {
      if (this.app.speech.isPlaying) {
        if (this.app.speech.isPaused) {
          this.app.speech.resume();
        } else {
          this.app.speech.pause();
        }
      } else if (this.selectedOrganId) {
        const meta = ORGAN_CATALOG[this.selectedOrganId];
        if (meta) {
          this.app.speech.speak(meta.speechNarration, meta.name);
        }
      }
    });

    this.btnAutoNarrate?.addEventListener('click', () => {
      const active = !this.app.speech.autoNarrate;
      this.app.speech.setAutoNarrate(active);
      this.btnAutoNarrate.classList.toggle('active', active);
    });

    // Card Actions
    this.btnFocusOrgan?.addEventListener('click', () => {
      if (this.app.organSelector.selectedOrgan) {
        this.app.cameraAnimator.focusOn(this.app.organSelector.selectedOrgan);
      }
    });

    this.btnIsolateOrgan?.addEventListener('click', () => {
      const active = !this.app.organSelector.isIsolateMode;
      this.app.organSelector.setIsolateMode(active);
      this.btnIsolateOrgan.classList.toggle('active', active);
      this.btnIsolateOrgan.textContent = active ? 'Restore All Organs' : 'Isolate Organ';
    });

    // Ghost Mode
    this.btnGhostMode?.addEventListener('click', () => {
      const active = !this.app.organSelector.isGhostMode;
      this.app.organSelector.setGhostMode(active);
      this.btnGhostMode.classList.toggle('active', active);
    });

    // Outer Layer Opacity Slider
    this.sliderOuterOpacity?.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      if (this.valOuterOpacity) this.valOuterOpacity.textContent = `${Math.round(val * 100)}%`;
      this.app.organSelector.setOuterOpacity(val);
    });

    // Slice Mode Drawer Toggle
    this.btnSliceMode?.addEventListener('click', () => {
      this.sliceDrawer.classList.toggle('open');
      this.btnSliceMode.classList.toggle('active', this.sliceDrawer.classList.contains('open'));
    });

    // Wireframe
    this.btnWireframe?.addEventListener('click', () => {
      const active = !this.btnWireframe.classList.contains('active');
      this.btnWireframe.classList.toggle('active', active);
      this.app.organSelector.setWireframe(active);
    });

    // Master Reset Camera & Selection
    this.btnResetView?.addEventListener('click', () => {
      this.resetEverything();
    });

    // Snapshot Export
    this.btnTakeSnapshot?.addEventListener('click', () => {
      this.app.snapshot.takeSnapshot();
    });

    // Hotspot landmark pins toggle
    this.btnToggleHotspots?.addEventListener('click', () => {
      const active = !this.app.hotspots.visible;
      this.app.hotspots.setVisible(active);
      this.btnToggleHotspots.classList.toggle('active', active);
    });

    // Mobile Sidebar toggle
    this.btnToggleSidebar?.addEventListener('click', () => {
      this.sidebar.classList.toggle('mobile-open');
    });

    // Slicing Sliders & Inverts
    this.toggleClipX?.addEventListener('change', (e) => this.app.clipping.setAxisEnabled('x', e.target.checked));
    this.toggleClipY?.addEventListener('change', (e) => this.app.clipping.setAxisEnabled('y', e.target.checked));
    this.toggleClipZ?.addEventListener('change', (e) => this.app.clipping.setAxisEnabled('z', e.target.checked));

    this.sliderClipX?.addEventListener('input', (e) => this.app.clipping.setAxisConstant('x', parseFloat(e.target.value)));
    this.sliderClipY?.addEventListener('input', (e) => this.app.clipping.setAxisConstant('y', parseFloat(e.target.value)));
    this.sliderClipZ?.addEventListener('input', (e) => this.app.clipping.setAxisConstant('z', parseFloat(e.target.value)));

    this.btnInvertX?.addEventListener('click', () => this.app.clipping.invertAxis('x'));
    this.btnInvertY?.addEventListener('click', () => this.app.clipping.invertAxis('y'));
    this.btnInvertZ?.addEventListener('click', () => this.app.clipping.invertAxis('z'));
    this.toggleHelpers?.addEventListener('change', (e) => this.app.clipping.setHelpersVisible(e.target.checked));

    // Custom Texture Upload Studio
    this.dropZone?.addEventListener('click', () => this.fileInput?.click());
    this.fileInput?.addEventListener('change', this._handleFileUpload.bind(this));

    this.dropZone?.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.dropZone.style.borderColor = 'var(--accent-cyan)';
    });
    this.dropZone?.addEventListener('dragleave', () => {
      this.dropZone.style.borderColor = '';
    });
    this.dropZone?.addEventListener('drop', (e) => {
      e.preventDefault();
      this.dropZone.style.borderColor = '';
      if (e.dataTransfer?.files?.length) {
        this._processImageFile(e.dataTransfer.files[0]);
      }
    });

    this.sliderRepeat?.addEventListener('input', (e) => {
      const rep = parseFloat(e.target.value);
      this.currentCustomTextureOptions.repeat = rep;
      if (this.valRepeat) this.valRepeat.textContent = `${rep}x`;
      if (this.app.organSelector.selectedOrgan) {
        const tex = this.app.textureManager.customTextures.get(this.app.organSelector.selectedOrgan.name);
        if (tex) {
          tex.repeat.set(rep, rep);
          tex.needsUpdate = true;
        }
      }
    });

    this.btnResetTexture?.addEventListener('click', () => {
      if (this.app.organSelector.selectedOrgan) {
        const id = this.app.organSelector.selectedOrgan.name;
        const meta = ORGAN_CATALOG[id];
        this.app.textureManager.resetCustomTexture(this.app.organSelector.selectedOrgan, meta?.defaultColor);
      }
    });

    // BP3D Dropdown change
    this.bp3dSelect?.addEventListener('change', async (e) => {
      const val = e.target.value;
      if (val) {
        this.setLoading(true, `Loading BP3D model ${val}...`);
        try {
          const partObj = await this.app.modelLoader.loadBP3DPart(val);
          this.app.organSelector.select(partObj);
          this.app.cameraAnimator.focusOn(partObj);
          this.displayBP3DCard(val);
        } catch (err) {
          console.error('Failed to load BP3D part:', err);
        }
        this.setLoading(false);
      }
    });
  }

  _initSearch() {
    if (!this.searchInput || !this.searchResults) return;

    const allItems = [
      ...Object.keys(ORGAN_CATALOG).map(k => ({
        id: k,
        name: ORGAN_CATALOG[k].name,
        latin: ORGAN_CATALOG[k].latinName,
        system: ORGAN_CATALOG[k].system,
        category: ORGAN_CATALOG[k].category,
        isBP3D: false
      })),
      ...BP3D_PARTS.map(p => ({
        id: p.id,
        name: p.name,
        latin: p.fmaId,
        system: p.category,
        category: 'bp3d',
        isBP3D: true
      }))
    ];

    this.searchInput.addEventListener('input', (e) => {
      const query = e.target.value.trim().toLowerCase();
      if (!query) {
        this.searchResults.classList.remove('open');
        this.searchResults.innerHTML = '';
        return;
      }

      const matches = allItems.filter(item => 
        item.name.toLowerCase().includes(query) ||
        item.latin.toLowerCase().includes(query) ||
        item.system.toLowerCase().includes(query)
      ).slice(0, 8);

      if (matches.length === 0) {
        this.searchResults.innerHTML = '<div class="search-item-empty">No anatomical match found</div>';
      } else {
        this.searchResults.innerHTML = matches.map(m => `
          <div class="search-item" data-id="${m.id}" data-bp3d="${m.isBP3D}">
            <div class="search-item-name">${m.name}</div>
            <div class="search-item-meta">${m.latin} • ${m.system}</div>
          </div>
        `).join('');

        this.searchResults.querySelectorAll('.search-item').forEach(el => {
          el.addEventListener('click', async () => {
            const id = el.dataset.id;
            const isBP3D = el.dataset.bp3d === 'true';
            this.searchInput.value = '';
            this.searchResults.classList.remove('open');

            if (isBP3D) {
              const partObj = await this.app.modelLoader.loadBP3DPart(id);
              this.app.organSelector.select(partObj);
              this.app.cameraAnimator.focusOn(partObj);
              this.displayBP3DCard(id);
            } else {
              const mesh = this.app.modelLoader.loadedOrgans.get(id);
              if (mesh) {
                this.app.selectOrgan(mesh);
              }
            }
          });
        });
      }

      this.searchResults.classList.add('open');
    });

    // Close search dropdown on click outside
    document.addEventListener('click', (e) => {
      if (!this.searchInput.contains(e.target) && !this.searchResults.contains(e.target)) {
        this.searchResults.classList.remove('open');
      }
    });

    // Enter key triggers first match
    this.searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const first = this.searchResults.querySelector('.search-item');
        if (first) first.click();
      }
    });
  }

  /**
   * Master State Reset: Clears highlights, restores opacities, clears slicing,
   * closes medical card, and resets camera.
   */
  resetEverything() {
    // 1. Clear selection highlight
    this.app.organSelector.clearSelection();

    // 2. Reset Ghost Mode & Outer Opacity to default
    this.app.organSelector.setGhostMode(true);
    this.app.organSelector.setOuterOpacity(0.2);
    if (this.sliderOuterOpacity) this.sliderOuterOpacity.value = 0.2;
    if (this.valOuterOpacity) this.valOuterOpacity.textContent = '20%';
    if (this.btnGhostMode) this.btnGhostMode.classList.add('active');

    // 3. Reset Wireframe & Isolate mode
    this.app.organSelector.setWireframe(false);
    if (this.btnWireframe) this.btnWireframe.classList.remove('active');
    this.app.organSelector.setIsolateMode(false);
    if (this.btnIsolateOrgan) {
      this.btnIsolateOrgan.classList.remove('active');
      this.btnIsolateOrgan.textContent = 'Isolate Organ';
    }

    // 4. Reset Clipping Planes and Sliders
    this.app.clipping.reset();
    if (this.toggleClipX) this.toggleClipX.checked = false;
    if (this.toggleClipY) this.toggleClipY.checked = false;
    if (this.toggleClipZ) this.toggleClipZ.checked = false;
    if (this.toggleHelpers) this.toggleHelpers.checked = false;
    if (this.sliderClipX) this.sliderClipX.value = 0.2;
    if (this.sliderClipY) this.sliderClipY.value = 1.2;
    if (this.sliderClipZ) this.sliderClipZ.value = 0.1;
    this.sliceDrawer?.classList.remove('open');
    this.btnSliceMode?.classList.remove('active');

    // 5. Close Medical Card & Stop Speech
    this.closeMedicalCard();

    // 6. Smoothly return camera to home view
    this.app.cameraAnimator.resetView();
  }

  _renderSystemFilters() {
    if (!this.systemFiltersContainer) return;
    this.systemFiltersContainer.innerHTML = '';

    SYSTEM_CATEGORIES.forEach(cat => {
      const pill = document.createElement('button');
      pill.className = `pill-filter ${cat.id === 'all' ? 'active' : ''}`;
      pill.innerHTML = `<span>${cat.icon}</span> <span>${cat.name}</span>`;
      pill.addEventListener('click', () => {
        this.systemFiltersContainer.querySelectorAll('.pill-filter').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        this._renderOrganList(cat.id);
        this.app.organSelector.setSystemVisible(cat.id, true);
      });
      this.systemFiltersContainer.appendChild(pill);
    });
  }

  _renderOrganList(filterCategory) {
    if (!this.organListContainer) return;
    this.organListContainer.innerHTML = '';

    Object.keys(ORGAN_CATALOG).forEach(id => {
      const organ = ORGAN_CATALOG[id];
      if (filterCategory !== 'all' && organ.category !== filterCategory) return;

      const item = document.createElement('div');
      item.className = `organ-tree-item ${this.selectedOrganId === id ? 'selected' : ''}`;
      item.dataset.id = id;
      item.innerHTML = `
        <div class="organ-item-left">
          <span class="organ-dot" style="background-color: ${organ.defaultColor}; color: ${organ.defaultColor};"></span>
          <span>${organ.name}</span>
        </div>
        <span style="font-size: 11px; opacity: 0.6;">${organ.latinName.split(' ')[0]}</span>
      `;

      item.addEventListener('click', () => {
        const mesh = this.app.modelLoader.loadedOrgans.get(id);
        if (mesh) {
          this.app.selectOrgan(mesh);
        }
      });

      this.organListContainer.appendChild(item);
    });
  }

  _populateBP3DDropdown() {
    if (!this.bp3dSelect) return;
    this.bp3dSelect.innerHTML = '<option value="">-- Explore BodyParts3D Models --</option>';
    BP3D_PARTS.forEach(part => {
      const opt = document.createElement('option');
      opt.value = part.id;
      opt.textContent = `${part.id} - ${part.name} (${part.category})`;
      this.bp3dSelect.appendChild(opt);
    });
  }

  openMedicalCard(organId) {
    const meta = ORGAN_CATALOG[organId];
    if (!meta) return;

    this.selectedOrganId = organId;

    // Highlight in left sidebar
    this.organListContainer?.querySelectorAll('.organ-tree-item').forEach(el => {
      el.classList.toggle('selected', el.dataset.id === organId);
    });

    // Populate header info
    if (this.cardOrganName) this.cardOrganName.textContent = meta.name;
    if (this.cardLatin) this.cardLatin.textContent = meta.latinName;
    if (this.cardSanskrit) this.cardSanskrit.textContent = `Veda: ${meta.sanskritName}`;
    if (this.cardSystemBadge) this.cardSystemBadge.textContent = `${meta.system} • ${meta.dimensions}`;

    // Populate Overview
    if (this.overviewSummary) this.overviewSummary.textContent = meta.summary;
    if (this.overviewChambers) {
      this.overviewChambers.innerHTML = meta.chambers.map(c => `<li>${c}</li>`).join('');
    }

    // Populate Physiology
    if (this.functionsList) {
      this.functionsList.innerHTML = meta.functions.map(f => `<li>${f}</li>`).join('');
    }

    // Populate Clinical
    if (this.pathologyList) {
      this.pathologyList.innerHTML = meta.pathology.map(p => `<li>${p}</li>`).join('');
    }
    if (this.bloodSupplyText) this.bloodSupplyText.textContent = meta.bloodSupply;
    if (this.innervationText) this.innervationText.textContent = meta.innervation;

    // Populate Veda correlation
    if (this.vedaText) this.vedaText.textContent = meta.vedaCorrelation;

    // Populate Reference Gallery
    this._renderReferenceGallery(meta.referenceImages || []);

    this.medicalCard.classList.add('visible');

    // Trigger Speech if auto-narrate is on
    if (this.app.speech.autoNarrate) {
      this.app.speech.speak(meta.speechNarration, meta.name);
    }
  }

  displayBP3DCard(bp3dId) {
    const part = BP3D_PARTS.find(p => p.id === bp3dId);
    if (!part) return;

    if (this.cardOrganName) this.cardOrganName.textContent = part.name;
    if (this.cardLatin) this.cardLatin.textContent = `Concept: ${part.fmaId}`;
    if (this.cardSanskrit) this.cardSanskrit.textContent = `BodyParts3D Release 4.0`;
    if (this.cardSystemBadge) this.cardSystemBadge.textContent = `${part.category} • Volume: ${part.volumeCm3} cm³`;

    if (this.overviewSummary) this.overviewSummary.textContent = part.description;
    if (this.overviewChambers) this.overviewChambers.innerHTML = `<li>FMA Ontology ID: ${part.fmaId}</li><li>OBJ Surface Mesh: ${bp3dId}.obj</li>`;

    this._renderReferenceGallery([
      { title: 'Anatomy CheatSheet', url: '/references/CheatSheet.png' },
      { title: 'Z-Anatomy System Layout', url: '/references/z_anatomy_splash.png' }
    ]);

    this.medicalCard.classList.add('visible');
  }

  _renderReferenceGallery(images) {
    if (!this.refGallery) return;
    this.refGallery.innerHTML = '';

    images.forEach(img => {
      const card = document.createElement('div');
      card.className = 'ref-thumb-card';
      card.title = `Click to map ${img.title} directly onto organ`;
      card.innerHTML = `
        <img class="ref-thumb-img" src="${img.url}" alt="${img.title}" loading="lazy">
        <div class="ref-thumb-title">${img.title}</div>
      `;
      card.addEventListener('click', () => {
        if (this.app.organSelector.selectedOrgan) {
          this.app.textureManager.bindCustomTexture(
            this.app.organSelector.selectedOrgan,
            img.url,
            this.currentCustomTextureOptions
          );
        }
      });
      this.refGallery.appendChild(card);
    });
  }

  _handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (file) {
      this._processImageFile(file);
    }
  }

  _processImageFile(file) {
    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid medical image or scan file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target.result;
      if (this.app.organSelector.selectedOrgan) {
        this.app.textureManager.bindCustomTexture(
          this.app.organSelector.selectedOrgan,
          dataUrl,
          this.currentCustomTextureOptions
        );
        this.switchTab('textures');
      }
    };
    reader.readAsDataURL(file);
  }

  closeMedicalCard() {
    this.medicalCard?.classList.remove('visible');
    this.selectedOrganId = null;
    this.organListContainer?.querySelectorAll('.organ-tree-item').forEach(el => el.classList.remove('selected'));
    this.app.speech.stop();
  }

  switchTab(tabId) {
    this.activeTab = tabId;
    this.tabButtons.forEach(btn => btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId));
    this.tabPanes.forEach(pane => pane.classList.toggle('active', pane.id === `tab-${tabId}`));
  }

  setAudioState(state) {
    if (!this.audioEqualizer || !this.btnPlayAudio) return;
    if (state.isPlaying && !state.isPaused) {
      this.audioEqualizer.classList.add('playing');
      this.btnPlayAudio.innerHTML = '❚❚';
      this.btnPlayAudio.title = 'Pause narration';
    } else {
      this.audioEqualizer.classList.remove('playing');
      this.btnPlayAudio.innerHTML = '▶';
      this.btnPlayAudio.title = 'Play narration';
    }
  }

  setLoading(isLoading, text = 'Loading 3D anatomy...') {
    if (!this.loadingScreen) return;
    if (isLoading) {
      this.loadingScreen.classList.remove('fade-out');
      if (this.loadingText) this.loadingText.textContent = text;
    } else {
      this.loadingScreen.classList.add('fade-out');
    }
  }

  updateProgress(percent, text) {
    if (this.loadingProgressBar) this.loadingProgressBar.style.width = `${percent}%`;
    if (this.loadingText && text) this.loadingText.textContent = text;
  }

  updateTelemetry(fps, triangles, calls) {
    if (this.statFps) this.statFps.textContent = fps;
    if (this.statTriangles) this.statTriangles.textContent = (triangles / 1000).toFixed(1) + 'k';
    if (this.statCalls) this.statCalls.textContent = calls;
  }
}
