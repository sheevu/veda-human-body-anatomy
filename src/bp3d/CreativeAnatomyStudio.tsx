import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ShieldCheck,
  Search,
  RotateCcw,
  RotateCw,
  Pause,
  Focus,
  BookOpen,
  FileText,
  X,
  ExternalLink,
  Activity,
  Sparkles,
  ArrowLeft,
  ChevronRight,
  Layers,
  Undo2,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import AnatomyScene from './scene';
import {
  SYSTEMS,
  DEFAULT_VISIBLE,
  conceptToRegion,
  getStructureExplanation,
  type Atlas,
  type Concept,
  type SceneState,
  type SystemId,
  type View
} from './anatomy';
import { structureInfo } from '../anatomy-knowledge';
import { sampleEvidence, evidenceFromReport, classifyEvidence, findingRegions, comparableTimeline } from '../health-evidence.js';
import { regions } from '../anatomy-regions.js';
import type { Report } from '../types';
import './creative-studio.css';

type Finding = ReturnType<typeof sampleEvidence>[number];

interface Props {
  report?: Report | null;
  onExit?: () => void;
  onSwitchToZAnatomy?: () => void;
}

const initialSceneState: SceneState = {
  explode: 0,
  visible: DEFAULT_VISIBLE,
  selected: [],
  isolate: false,
  view: 'three-quarter',
  rotate: false,
  reset: 0,
  highlightedIds: []
};

export default function CreativeAnatomyStudio({ report, onExit, onSwitchToZAnatomy }: Props) {
  const [atlas, setAtlas] = useState<Atlas | null>(null);
  const [state, setState] = useState<SceneState>(initialSceneState);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [hi, setHi] = useState(false);
  const [sampleMap, setSampleMap] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailTab, setDetailTab] = useState<'anatomy' | 'findings'>('anatomy');
  const [chosenConcept, setChosenConcept] = useState<Concept | null>(null);

  // Load atlas.json from /models/bp3d/
  useEffect(() => {
    const abort = new AbortController();
    setProgress(0);
    setError('');
    fetch('/models/bp3d/atlas.json', { signal: abort.signal })
      .then(r => {
        if (!r.ok) throw new Error('Could not load the BodyParts3D atlas manifest.');
        return r.json();
      })
      .then(data => setAtlas(data as Atlas))
      .catch(e => {
        if (e.name !== 'AbortError') setError(e.message);
      });
    return () => abort.abort();
  }, []);

  const partsMap = useMemo(() => new Map(atlas?.parts.map(p => [p.id, p])), [atlas]);

  // Active findings: either sample findings or report findings
  const findings: Finding[] = useMemo(() => {
    if (sampleMap) return sampleEvidence();
    if (report) return evidenceFromReport(report);
    return [];
  }, [sampleMap, report]);

  // Correlate findings to 3D parts to highlight in shader
  const highlightedPartIds = useMemo(() => {
    if (!atlas || !findings.length) return [];
    const attentionRegions = new Set<string>();
    findings.forEach(f => {
      const cls = classifyEvidence(f);
      if (cls.attention === 'outside-range' || cls.status === 'within') {
        findingRegions(f).forEach(r => attentionRegions.add(r));
      }
    });

    return atlas.parts
      .filter(p => {
        const reg = conceptToRegion(p.name);
        return reg && attentionRegions.has(reg);
      })
      .map(p => p.id);
  }, [atlas, findings]);

  useEffect(() => {
    setState(s => ({ ...s, highlightedIds: highlightedPartIds }));
  }, [highlightedPartIds]);

  // Selected structures
  const selectedPart = partsMap.get(state.selected[0] || '');
  const activeRegion = selectedPart ? conceptToRegion(selectedPart.name) : null;
  const regionMeta = activeRegion ? (regions as Record<string, { en: string; hi: string; system: string; systemHi: string }>)[activeRegion] : null;

  // Linked findings for the currently selected structure
  const linkedFindings = useMemo(() => {
    if (!activeRegion) return [];
    return findings.filter(f => findingRegions(f).includes(activeRegion));
  }, [findings, activeRegion]);

  // Selected system
  const currentSystem = SYSTEMS.find(s => s.id === selectedPart?.system);

  // Concept selection handler
  function selectConcept(concept: Concept) {
    setChosenConcept(concept);
    setState(s => ({
      ...s,
      selected: concept.elements,
      isolate: false,
      rotate: false,
      focusTimestamp: Date.now()
    }));
    setDetailOpen(true);
    setSearchOpen(false);
  }

  // Part click handler from 3D canvas
  function selectPartById(id: string) {
    const p = partsMap.get(id);
    if (!p) return;
    setChosenConcept({ id: p.conceptId, name: p.name, elements: [id] });
    setState(s => ({
      ...s,
      selected: [id],
      isolate: false,
      rotate: false
    }));
    setDetailOpen(true);
  }

  // System toggle
  function toggleSystem(sysId: SystemId) {
    setState(s => ({
      ...s,
      selected: [],
      isolate: false,
      visible: s.visible.includes(sysId) ? s.visible.filter(x => x !== sysId) : [...s.visible, sysId]
    }));
  }

  // Preset filters
  function applyPreset(type: 'all' | 'skeleton' | 'organs' | 'cardiovascular' | 'nervous') {
    let visible: SystemId[] = [];
    if (type === 'all') visible = SYSTEMS.map(s => s.id);
    if (type === 'skeleton') visible = ['skeletal'];
    if (type === 'organs') visible = ['cardiac', 'respiratory', 'digestive', 'urinary', 'endocrine'];
    if (type === 'cardiovascular') visible = ['cardiac', 'arterial', 'venous'];
    if (type === 'nervous') visible = ['nervous', 'sensory'];

    setState(s => ({
      ...s,
      visible,
      selected: [],
      isolate: false,
      reset: s.reset + 1
    }));
  }

  // Search filter
  const searchResults = useMemo(() => {
    if (!atlas) return [];
    const q = searchQuery.toLowerCase().trim();
    if (!q) {
      return ['heart', 'kidney', 'liver', 'brain', 'stomach', 'pancreas', 'biceps', 'femur']
        .map(n => atlas.concepts.find(c => c.name.toLowerCase().includes(n)))
        .filter((c): c is Concept => !!c);
    }
    return atlas.concepts
      .filter(c => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
      .slice(0, 45);
  }, [atlas, searchQuery]);

  // Structure knowledge for selected part
  const knowledge = useMemo(() => {
    if (!selectedPart) return null;
    return structureInfo({
      id: selectedPart.id,
      name: selectedPart.name,
      sourceName: selectedPart.name,
      system: selectedPart.system,
      center: [0, 0, 0],
      size: [1, 1, 1]
    });
  }, [selectedPart]);

  const visibleCount = atlas?.parts.filter(p =>
    state.isolate ? state.selected.includes(p.id) : state.visible.includes(p.system) || state.selected.includes(p.id)
  ).length ?? 0;

  return (
    <main className="cas-studio" lang={hi ? 'hi' : 'en'}>
      {/* 3D Scene Viewport */}
      {atlas && (
        <AnatomyScene
          atlas={atlas}
          state={state}
          onSelect={selectPartById}
          onProgress={n => setProgress(n)}
          onError={msg => setError(msg)}
        />
      )}

      {/* Header Overlay */}
      <header className="cas-header">
        <a href="/" className="cas-brand" onClick={e => { if (onExit) { e.preventDefault(); onExit(); } }}>
          <span className="cas-brand-symbol">
            <ShieldCheck size={22} />
          </span>
          <div className="cas-brand-title">
            <h1>
              VEDASHIELD <span className="cas-badge">3D EXPLODED ATLAS</span>
            </h1>
            <small>
              {atlas ? atlas.parts.length.toLocaleString() : '2,234'} {hi ? 'संरचनाएं · BodyParts3D 4.0' : 'modeled structures · BodyParts3D 4.0'}
            </small>
          </div>
        </a>

        <div className="cas-nav-actions">
          <button className="cas-btn" onClick={() => setHi(!hi)}>
            {hi ? 'English' : 'हिंदी'}
          </button>

          <button
            className={`cas-btn ${sampleMap ? 'active' : ''}`}
            onClick={() => setSampleMap(!sampleMap)}
            title="Toggle synthetic clinical lab findings"
          >
            <Sparkles size={14} />
            <span>{sampleMap ? (hi ? 'नमूना रिपोर्ट चालू' : 'Sample Findings On') : (hi ? 'नमूना रिपोर्ट बंद' : 'Sample Findings Off')}</span>
          </button>

          <button
            className={`cas-btn ${searchOpen ? 'active' : ''}`}
            onClick={() => setSearchOpen(!searchOpen)}
            aria-label="Search structures"
          >
            <Search size={14} />
            <span>{hi ? 'संरचना खोजें' : 'Search'}</span>
          </button>

          {onSwitchToZAnatomy && (
            <button className="cas-btn" onClick={onSwitchToZAnatomy}>
              <Layers size={14} />
              <span>{hi ? 'Z-Anatomy एटलस' : 'Z-Anatomy Atlas'}</span>
            </button>
          )}
          <button className="cas-btn" onClick={() => setState(s => ({ ...s, focusTimestamp: Date.now() }))} title={hi ? 'ज़ूम इन' : 'Focus / Zoom In'}>
            <ZoomIn size={14} />
          </button>
          <button className="cas-btn" onClick={() => setState(s => ({ ...s, selected: [], isolate: false, explode: 0, reset: s.reset + 1 }))} title={hi ? 'रीसेट' : 'Reset View'}>
            <RotateCcw size={14} />
          </button>

          {onExit && (
            <button className="cas-btn" onClick={onExit}>
              <ArrowLeft size={14} />
              <span>{hi ? 'कार्यक्षेत्र' : 'Workspace'}</span>
            </button>
          )}
        </div>
      </header>
      <div style={{ position: 'absolute', top: 74, left: 16, right: 16, zIndex: 15, display: 'flex', flexWrap: 'wrap', gap: 6, pointerEvents: 'none' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, pointerEvents: 'auto' }}>
          {(['brain', 'heart', 'lungs', 'liver', 'kidneys', 'pancreas', 'stomach', 'intestines'] as const).map(org => (
            <button
              key={org}
              className="cas-btn"
              style={{ padding: '4px 10px', fontSize: 11 }}
              onClick={() => {
                const match = atlas?.parts.find(p => p.name.toLowerCase().includes(org === 'kidneys' ? 'kidney' : org === 'intestines' ? 'colon' : org));
                if (match) {
                  setState(s => ({ ...s, selected: [match.id], focusTimestamp: Date.now() }));
                  setDetailOpen(true);
                }
              }}
            >
              {hi ? regions[org].hi : regions[org].en}
            </button>
          ))}
        </div>
        {findings.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginLeft: 'auto', pointerEvents: 'auto' }}>
            {findings.map(f => {
              const ev = classifyEvidence(f);
              const regs = findingRegions(f);
              return (
                <button
                  key={f.id}
                  className="cas-btn"
                  style={{
                    padding: '4px 10px',
                    fontSize: 11,
                    borderColor: ev.attention === 'outside-range' ? '#f59e0b' : '#4db6ac',
                    background: 'rgba(13, 24, 34, 0.88)'
                  }}
                  onClick={() => {
                    const targetReg = regs[0];
                    const match = targetReg ? atlas?.parts.find(p => p.name.toLowerCase().includes(targetReg === 'kidneys' ? 'kidney' : targetReg)) : null;
                    if (match) {
                      setState(s => ({ ...s, selected: [match.id], focusTimestamp: Date.now() }));
                      setDetailOpen(true);
                    }
                  }}
                >
                  <span>{f.name}: <strong>{f.value} {f.unit}</strong></span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Systems Left Sidebar */}
      <aside className="cas-systems-panel cas-glass" aria-label="Anatomical systems">
        <div className="cas-panel-head">
          <h2>{hi ? 'शारीरिक तंत्र' : 'Body Systems'}</h2>
          <span className="cas-badge">{SYSTEMS.length}</span>
        </div>

        <div className="cas-presets">
          <button onClick={() => applyPreset('all')}>{hi ? 'सभी' : 'All'}</button>
          <button onClick={() => applyPreset('skeleton')}>{hi ? 'कंकाल' : 'Skeleton'}</button>
          <button onClick={() => applyPreset('organs')}>{hi ? 'प्रमुख अंग' : 'Organs'}</button>
          <button onClick={() => applyPreset('cardiovascular')}>{hi ? 'रक्त संचार' : 'Cardio'}</button>
          <button onClick={() => applyPreset('nervous')}>{hi ? 'तंत्रिकाएं' : 'Nerves'}</button>
        </div>

        <div className="cas-system-list">
          {SYSTEMS.map(sys => {
            const count = atlas?.parts.filter(p => p.system === sys.id).length || 0;
            const isVisible = state.visible.includes(sys.id);
            return (
              <div key={sys.id} className="cas-system-row">
                <button
                  className={`cas-sys-btn ${isVisible ? 'active' : ''}`}
                  onClick={() => setState(s => ({ ...s, visible: [sys.id], selected: [], isolate: false }))}
                  title={hi ? `${sys.hi} केवल देखें` : `Show only ${sys.name}`}
                >
                  <span className="cas-sys-dot" style={{ background: sys.color }} />
                  <span>{hi ? sys.hi : sys.name}</span>
                  <span className="cas-sys-count">{count}</span>
                </button>
                <button
                  className={`cas-sys-toggle ${isVisible ? 'on' : ''}`}
                  onClick={() => toggleSystem(sys.id)}
                  aria-label={`Toggle ${sys.name}`}
                >
                  <i />
                </button>
              </div>
            );
          })}
        </div>

        <div className="cas-panel-foot">
          <span>{visibleCount.toLocaleString()} {hi ? 'दृश्य भाग' : 'pieces visible'}</span>
          <button onClick={() => setState(s => ({ ...s, visible: [], selected: [], isolate: false }))}>
            {hi ? 'सभी छिपाएं' : 'Hide all'}
          </button>
        </div>
      </aside>

      {/* Camera Orientation & Zoom HUD (Right) */}
      <nav className="cas-view-controls cas-glass" aria-label="Camera controls">
        <button
          onClick={() => setState(s => ({ ...s, zoomDelta: (s.zoomDelta || 0) + 1 }))}
          title={hi ? 'ज़ूम इन करें' : 'Zoom in closer'}
          aria-label="Zoom in"
        >
          <ZoomIn size={16} />
        </button>
        <button
          onClick={() => setState(s => ({ ...s, zoomDelta: (s.zoomDelta || 0) - 1 }))}
          title={hi ? 'ज़ूम आउट करें' : 'Zoom out'}
          aria-label="Zoom out"
        >
          <ZoomOut size={16} />
        </button>
        <button
          className={state.selected.length > 0 ? 'active' : ''}
          onClick={() => setState(s => ({ ...s, focusTimestamp: Date.now() }))}
          title={hi ? 'चयनित अंग पर केंद्रित करें' : 'Focus on selected structure'}
          aria-label="Focus on target"
        >
          <Focus size={16} />
        </button>
        <hr />
        {(['three-quarter', 'front', 'side', 'back'] as View[]).map((v, i) => (
          <button
            key={v}
            className={state.view === v ? 'active' : ''}
            onClick={() => setState(s => ({ ...s, view: v, reset: s.reset + 1, rotate: false }))}
            title={`${v} perspective`}
          >
            {['¾', 'F', 'S', 'B'][i]}
          </button>
        ))}
        <hr />
        <button
          className={state.rotate ? 'active' : ''}
          onClick={() => setState(s => ({ ...s, rotate: !s.rotate }))}
          title={state.rotate ? 'Stop auto-rotate' : 'Auto rotate body'}
        >
          {state.rotate ? <Pause size={16} /> : <RotateCw size={16} />}
        </button>
        <button
          onClick={() => setState({ ...initialSceneState, reset: state.reset + 1 })}
          title="Reset orientation"
        >
          <RotateCcw size={16} />
        </button>
      </nav>

      {/* Bottom Explode Anatomy Dock */}
      <div className="cas-bottom-dock cas-glass">
        <div className="cas-explode-slider-box">
          <div className="cas-explode-header">
            <span>{hi ? 'शरीर संरचना का विस्तार (Explode Anatomy)' : 'Explode Anatomy Inventory'}</span>
            <output>{Math.round(state.explode * 100)}%</output>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={Math.round(state.explode * 100)}
            onChange={e =>
              setState(s => ({
                ...s,
                explode: Number(e.target.value) / 100,
                view: Number(e.target.value) > 80 ? 'front' : s.view,
                rotate: false
              }))
            }
            className="cas-slider"
            aria-label="Explode anatomy slider"
          />
          <div className="cas-slider-labels">
            <span>{hi ? 'संयोजित शरीर (0%)' : 'Assembled (0%)'}</span>
            <span>{hi ? 'विस्तारित ग्रिड (100%)' : 'Every piece separated (100%)'}</span>
          </div>
        </div>
        <button
          className="cas-btn"
          onClick={() => setState(s => ({ ...s, explode: 0, reset: s.reset + 1 }))}
          title="Assemble body"
        >
          <Undo2 size={15} />
          <span>{hi ? 'पुनः संयोजित करें' : 'Assemble'}</span>
        </button>
      </div>

      {/* Global Concept Search Modal */}
      {searchOpen && (
        <aside className="cas-search-panel cas-glass">
          <div className="cas-panel-head">
            <h2>{hi ? 'संरचना खोजें' : 'Search Anatomical Concepts'}</h2>
            <button className="cas-detail-close" onClick={() => setSearchOpen(false)}>
              <X size={16} />
            </button>
          </div>
          <div className="cas-search-input-box">
            <Search size={16} color="#788e9f" />
            <input
              autoFocus
              placeholder={hi ? 'हृदय, गुर्दा, फेफड़े, तंत्रिका…' : 'Heart, kidney, liver, femur, nerve…'}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="cas-search-results">
            {searchResults.map(c => (
              <button key={c.id} className="cas-search-item" onClick={() => selectConcept(c)}>
                <span>{c.name}</span>
                <small>{c.elements.length} {c.elements.length === 1 ? 'mesh' : 'meshes'}</small>
              </button>
            ))}
            {!searchResults.length && (
              <p style={{ fontSize: 12, color: '#7b8e9f', padding: '12px 6px' }}>
                {hi ? 'कोई परिणाम नहीं मिला।' : 'No matching anatomical structures found.'}
              </p>
            )}
          </div>
        </aside>
      )}

      {/* Detailing & Insights Panel (A CLOSER LOOK) */}
      {detailOpen && selectedPart && (
        <aside className="cas-detail-panel cas-glass" aria-label="Structure details">
          <div className="cas-detail-head">
            <div>
              <div className="cas-detail-kicker">
                {currentSystem?.name.toUpperCase()} · {state.selected.length} {state.selected.length === 1 ? 'PIECE' : 'PIECES'}
              </div>
              <h3 className="cas-detail-title">
                {hi && regionMeta ? `${regionMeta.hi} · ` : ''}
                {chosenConcept?.name || selectedPart.name}
              </h3>
            </div>
            <button className="cas-detail-close" onClick={() => setDetailOpen(false)}>
              <X size={18} />
            </button>
          </div>

          <span className="cas-tag">
            {knowledge?.kind || 'Organ anatomy'} · {chosenConcept?.id || selectedPart.id}
          </span>

          <div className="cas-detail-tabs">
            <button
              className={detailTab === 'anatomy' ? 'active' : ''}
              onClick={() => setDetailTab('anatomy')}
            >
              <BookOpen size={14} /> {hi ? 'शरीर रचना' : 'Anatomy'}
            </button>
            <button
              className={detailTab === 'findings' ? 'active' : ''}
              onClick={() => setDetailTab('findings')}
            >
              <FileText size={14} /> {hi ? 'जांच परिणाम' : 'Findings'}
              {linkedFindings.length > 0 && <b>{linkedFindings.length}</b>}
            </button>
          </div>

          <div className="cas-detail-body">
            {detailTab === 'anatomy' ? (
              <>
                <div className="cas-detail-section">
                  <h4>{hi ? 'सरल शब्दों में' : 'In simple terms'}</h4>
                  <p>{getStructureExplanation(chosenConcept?.name || selectedPart.name, selectedPart.system, hi)}</p>
                </div>

                <div className="cas-detail-section">
                  <h4>{hi ? 'शारीरिक कार्य व संबंध' : 'How it fits together'}</h4>
                  <p>
                    {knowledge?.detail ||
                      (hi
                        ? 'यह संरचना आसपास के ऊतकों और अंगों के साथ मिलकर शारीरिक क्रियाओं का समन्वय करती है।'
                        : 'This anatomical structure works synchronously with adjacent vascular and musculoskeletal networks.')}
                  </p>
                </div>

                {state.selected.length > 1 && (
                  <div className="cas-detail-section">
                    <h4>{hi ? 'शामिल संरचनाएं' : 'Included Modeled Pieces'} ({state.selected.length})</h4>
                    <p style={{ fontSize: 12, color: '#8aa1b5' }}>
                      {state.selected.map(id => partsMap.get(id)?.name).filter(Boolean).slice(0, 15).join(', ')}
                      {state.selected.length > 15 && ` + ${state.selected.length - 15} more`}
                    </p>
                  </div>
                )}

                <a
                  className="cas-btn"
                  style={{ marginTop: 12, width: '100%' }}
                  href={knowledge?.source || 'https://lifesciencedb.jp/bp3d/'}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink size={13} />
                  <span>{hi ? 'चिकित्सा संदर्भ पढ़ें' : 'Read Anatomical Source'}</span>
                </a>
              </>
            ) : (
              <>
                {!linkedFindings.length ? (
                  <div style={{ textAlign: 'center', padding: '30px 10px', color: '#7b8e9f' }}>
                    <FileText size={32} style={{ margin: '0 auto 10px auto', opacity: 0.5 }} />
                    <p style={{ fontSize: 13, fontWeight: 500, color: '#c9d8e5' }}>
                      {hi ? 'इस संरचना से कोई जांच परिणाम नहीं जुड़ा है' : 'No reviewed findings linked'}
                    </p>
                    <p style={{ fontSize: 11, marginTop: 6 }}>
                      {hi
                        ? 'नमूना रिपोर्ट टॉगल चालू करें या कार्यक्षेत्र में सत्यापित रिपोर्ट जोड़ें।'
                        : 'Enable Sample Findings above or link a verified report from your workspace.'}
                    </p>
                  </div>
                ) : (
                  linkedFindings.map(f => {
                    const res = classifyEvidence(f);
                    const timeline = comparableTimeline(findings, f.name, f.unit);
                    return (
                      <article key={f.id} className="cas-finding-card">
                        <span className={`cas-status-badge ${res.attention}`}>
                          {res.label}
                        </span>
                        <div style={{ fontSize: 14, fontWeight: 600, color: '#f0f6fc' }}>
                          {f.name}
                        </div>
                        <div className="cas-finding-val">
                          {f.value} <small>{f.unit}</small>
                        </div>
                        <div className="cas-finding-range">
                          {hi ? 'दर्ज लैब सीमा' : 'Supplied range'}: {f.range || 'Not supplied'}
                        </div>
                        <p style={{ fontSize: 12, color: '#abbecd', lineHeight: 1.5 }}>
                          {res.status === 'high' || res.status === 'low'
                            ? hi
                              ? `यह मान दर्ज सीमा से ${res.status === 'high' ? 'अधिक' : 'कम'} है। यह चिकित्सीय निदान नहीं है।`
                              : `This value is ${res.status === 'high' ? 'above' : 'below'} the entered laboratory range. This does not diagnose a disease.`
                            : hi
                            ? 'यह मान दर्ज प्रयोगशाला सीमा में है।'
                            : 'This value falls within the entered reference range.'}
                        </p>

                        <details className="cas-provenance">
                          <summary>{hi ? 'यह परिणाम कहां से आया?' : 'Why am I seeing this?'}</summary>
                          <dl>
                            <dt>{hi ? 'दस्तावेज़' : 'Document'}</dt>
                            <dd>{f.source.document}</dd>
                            <dt>{hi ? 'मूल पाठ' : 'Quote'}</dt>
                            <dd>{f.source.quote}</dd>
                            <dt>{hi ? 'विश्वसनीयता' : 'Confidence'}</dt>
                            <dd>{f.source.confidence ? `${Math.round(f.source.confidence * 100)}%` : 'Verified'}</dd>
                            <dt>{hi ? 'संबंध' : 'Organ link'}</dt>
                            <dd>{findingRegions(f).join(' & ')}</dd>
                          </dl>
                        </details>

                        {timeline.length > 1 && (
                          <div style={{ marginTop: 10, fontSize: 11 }}>
                            <strong>{hi ? 'ऐतिहासिक रुझान' : 'Timeline'}:</strong>
                            <div style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                              {timeline.map((t: Finding) => (
                                <span key={t.id} style={{ background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: 4 }}>
                                  {t.date}: {t.value} {t.unit}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })
                )}
              </>
            )}
          </div>

          <div className="cas-detail-actions">
            <button
              className="cas-btn"
              onClick={() => setState(s => ({ ...s, focusTimestamp: Date.now() }))}
              title={hi ? 'इस अंग पर ज़ूम करें' : 'Zoom camera onto this structure'}
            >
              <ZoomIn size={15} />
              <span>{hi ? 'अंग पर ज़ूम करें' : 'Focus Close-up'}</span>
            </button>
            <button
              className={`cas-btn ${state.isolate ? 'active' : ''}`}
              onClick={() => setState(s => ({ ...s, isolate: !s.isolate, explode: 0 }))}
            >
              <Focus size={15} />
              <span>{state.isolate ? (hi ? 'संपूर्ण शरीर दिखाएं' : 'Show Full Body') : (hi ? 'अलग देखें (Isolate)' : 'Isolate Structure')}</span>
            </button>
            <button
              className="cas-btn"
              onClick={() => {
                setState(s => ({ ...s, selected: [], isolate: false }));
                setDetailOpen(false);
              }}
            >
              {hi ? 'चयन हटाएं' : 'Clear selection'}
            </button>
          </div>
        </aside>
      )}

      {/* Loading Overlay */}
      {progress < 100 && !error && (
        <div className="cas-loader cas-glass" role="status">
          <Activity size={24} color="#4db6ac" />
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#f0f6fc' }}>
              {hi ? '3D शरीर संरचना तैयार हो रही है…' : 'Preparing 3D Anatomy Model…'}
            </div>
            <div style={{ fontSize: 11, color: '#7b93a8', marginTop: 3 }}>
              {progress}% · {atlas?.parts.length || 2234} {hi ? 'भाग लोड हो रहे हैं' : 'structures loaded'}
            </div>
            <div className="cas-loader-bar">
              <div className="cas-loader-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="cas-loader cas-glass" role="alert" style={{ flexDirection: 'column' }}>
          <p style={{ color: '#ee9867', margin: 0 }}>{error}</p>
          <button className="cas-btn" onClick={() => window.location.reload()}>
            {hi ? 'पुनः लोड करें' : 'Reload'}
          </button>
        </div>
      )}
    </main>
  );
}
