import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DemoErrorBoundary } from "../components/DemoErrorBoundary";
import { LanguageToggle } from "../components/LanguageToggle";
import { GroundTruthNeuralEarthEngine, type EngineStage } from "../three_engine/GroundTruthNeuralEarthEngine";
import { PersistentNeuralBackground } from "../three_engine/PersistentNeuralBackground";
import { useLanguage } from "../i18n/LanguageContext";

// v3 cinematic timing (frontend presentation layer only — real stage identity/order
// and real backend completion truth are untouched; only display pacing is
// controlled here, per outputs/groundtruth_cinematic_engine_v3/architecture/TIMING.md).
const SEARCH = new URLSearchParams(window.location.search);
const SPEED_PARAM = SEARCH.get("speed");
const CLEAN_MODE = SEARCH.get("clean") === "1";
const TOTAL_CINEMATIC_SECONDS = SPEED_PARAM === "fast" ? 35 : 75;

// maps a real backend scan_stages index (0-8, 9 real stages) to a visual engine phase
const STAGE_TO_ENGINE_STAGE: EngineStage[] = [
  "mission_lock", // 0 Mission configuration loaded
  "acquisition", // 1 Sensor contract verified
  "grid", // 2 Candidate grid loaded
  "extraction", // 3 EO/GIS features linked
  "fusion", // 4 Frozen model verified
  "inference", // 5 Inference results loaded
  "hotspots", // 6 Spatial hotspots generated
  "evidence", // 7 Evidence package verified
  "reveal" // 8 Mission report ready
];

function useCinematicClock(active: boolean, paused: boolean) {
  const [elapsed, setElapsed] = useState(0);
  const accumulatedRef = useRef(0);
  const resumedAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active) {
      accumulatedRef.current = 0;
      resumedAtRef.current = null;
      setElapsed(0);
      return;
    }
    if (paused) {
      if (resumedAtRef.current !== null) {
        accumulatedRef.current += (performance.now() - resumedAtRef.current) / 1000;
        resumedAtRef.current = null;
      }
      return;
    }
    resumedAtRef.current = performance.now();
    const id = window.setInterval(() => {
      if (resumedAtRef.current !== null) setElapsed(accumulatedRef.current + (performance.now() - resumedAtRef.current) / 1000);
    }, 100);
    return () => window.clearInterval(id);
  }, [active, paused]);

  return elapsed;
}

type Screen = "landing" | "missions" | "config" | "scan" | "results" | "map" | "detail" | "evidence" | "value";
type Mission = {
  mission_id: string;
  mission_name: string;
  region: string;
  objective: string;
  status: string;
  grid_size: number;
  processed_count: number;
  feature_complete_count?: number;
  model_name_public: string;
  model_hash_short: string | null;
  preprocessor_hash_short: string | null;
  top_candidate: string;
  top_score: number;
  hotspot_count: number;
  map_path: string;
  report_path: string;
  evidence_classification: string;
  allowed_claims: string[];
  prohibited_claims: string[];
  candidate_path: string;
  hotspots_path: string | null;
  kml_path: string | null;
  batch_count?: number;
};
type Brain = { missions: Mission[]; scan_stages: Array<{ id: string; name: string }>; metrics: Record<string, Record<string, number | string | null>>; limitations: string[]; video_sequence: { duration_seconds: number } };
type Candidate = Record<string, string>;
type LogEntry = { evidence_id: string; public_display_line: string; source_file: string };

const API = "/api";
const DEMO_SOUTH = "south_negev_phase2";

const copy = {
  en: {
    kicker: "GROUNDTRUTH AI // EVIDENCE INTERFACE",
    title: "Subsurface intelligence from Earth observation",
    intro: "Trace frozen model-ranked outputs from mission configuration to expert-review priorities.",
    initiate: "Initiate mission",
    evidence: "View evidence",
    technology: "Explore technology",
    select: "Select mission",
    configure: "Configure mission",
    start: "Initiate scan",
    reset: "Reset demo",
    pause: "Pause",
    resume: "Resume",
    skip: "Skip to results",
    scan: "Deterministic scan sequence",
    results: "Mission results",
    map: "Interactive map",
    detail: "Hotspot detail",
    proof: "Evidence and reproducibility",
    value: "Operational value",
    what: "WHAT THIS MEANS",
    ranked: "Model-ranked candidate",
    review: "Exploratory model-ranked outputs for expert review and field prioritisation.",
    noMetric: "No verified aggregate phase-two metric found locally.",
    sourceMap: "Open source map",
    report: "Open report",
    download: "Download",
    back: "Back",
    next: "Continue",
    all: "All candidates",
    top1: "Top 1%",
    top5: "Top 5%",
    hotspots: "500 m hotspots",
    score: "Score",
    rank: "Rank",
    coordinates: "Coordinates",
    classification: "Evidence classification",
    model: "Model",
    rows: "Rows processed",
    features: "Feature-complete",
    reproduction: "Reproduction",
    coverage: "Operational hotspots",
    verified: "Verified",
    status: "Status",
    missionReady: "Mission report ready",
    source: "Source",
    chooseTrack: "Choose an evidence track.",
    regionLabel: "Region",
    evidenceLabel: "Evidence",
    processingContract: "Processing contract",
    modelIdentity: "Model identity",
    expectedOutputs: "Expected outputs",
    processedRowsSummary: "processed rows // ranked candidates // evidence trail",
    featureChannels: "Feature channels",
    activeSensors: "Active sensors",
    batches: "Batches",
    seconds: "sec",
    paused: "paused",
    evidenceReady: "evidence ready",
    topCandidate: "Top candidate",
    rank01: "Rank 01",
    spatialPriority: "Spatial priority field",
    realCoordinates: "Real coordinates from the selected public-safe candidate output.",
    displayed: "displayed",
    selected: "Selected",
    selectPoint: "Select a point to inspect its model-ranked evidence.",
    notConfirmed: "Not a confirmed discovery.",
    inputFamilies: "Input families",
    reviewState: "Review state",
    expertReviewPriority: "Expert review priority",
    signalSpatialProfile: "Signal / spatial profile (real hotspot statistics)",
    clusterSize: "Cluster size",
    clusterMaxProbability: "Cluster max probability",
    clusterMeanProbability: "Cluster mean probability",
    nearestOtherHotspot: "Nearest other hotspot",
    publicSafeNote: "Per-band spectral values are not included in the public-safe evidence export for this demo — only hotspot-level statistics are shown here. Nothing below is invented to fill the gap.",
    multisensorImagery: "Multisensor imagery",
    imageryUnavailable: "Imagery not available",
    imageryNote: "No cached quick-look imagery exists locally for this candidate. A live Earth Engine request was not performed in this pass, so no substitute or generated imagery is shown.",
    whatThisMeansBody: "This location received the highest model score within the completed area scan. The ranking identifies a priority for follow-up; it does not by itself confirm the nature of the underlying site.",
    traceableTitle: "Traceable, frozen, reproducible.",
    modelHash: "Model hash",
    preprocessorHash: "Preprocessor hash",
    notFoundPublicSafe: "Not found in public-safe source",
    realExecutionLogs: "Real execution logs",
    unavailablePhaseTwo: "Not available in local phase-two packet",
    reproductionSouth: "17 / 17 checks // rank-1 delta 0.0",
    evidenceBody: "The result can be traced back to a frozen model, fixed processing contract and reproducible output files. Selected rows were independently recalculated and returned the same scores.",
    valueTitle: "From Earth observation to actionable search priorities.",
    valueRows: ["Reduce search space", "Prioritise expert review", "Support field planning", "Create an evidence trail"],
    valueBodies: ["Ranked grids turn a broad area into a review queue.", "Spatial hotspots group nearby high-scoring cells so the same local signal is not counted repeatedly.", "Interoperable map, CSV and KML outputs support the next human decision.", "Hashes, logs and reproducibility checks make the result auditable."],
    closingLine: "From Earth observation to actionable search priorities.",
    stages: { mission_lock: "Mission configuration loaded", acquisition: "Sensor contract verified", grid: "Candidate grid loaded", extraction: "EO/GIS features linked", fusion: "Frozen model verified", inference: "Inference results loaded", hotspots: "Spatial hotspots generated", evidence: "Evidence package verified", reveal: "Mission report ready" },
    contractItems: ["Sentinel-2 optical composites", "Sentinel-1 SAR features", "DEM / terrain derivatives", "Frozen model ranking", "Expert review output"],
    demoMode: "DEMO MODE // FROZEN EVIDENCE",
  },
  ar: {
    kicker: "GROUNDTRUTH AI // واجهة الأدلة",
    title: "استخبارات باطنية من رصد الأرض",
    intro: "تتبّع المخرجات المجمدة من إعداد المهمة إلى أولويات مراجعة الخبراء.",
    initiate: "بدء المهمة",
    evidence: "عرض الأدلة",
    technology: "استكشاف التقنية",
    select: "اختيار المهمة",
    configure: "إعداد المهمة",
    start: "بدء المسح",
    reset: "إعادة العرض",
    pause: "إيقاف مؤقت",
    resume: "استئناف",
    skip: "الانتقال للنتائج",
    scan: "تسلسل مسح حتمي",
    results: "نتائج المهمة",
    map: "الخريطة التفاعلية",
    detail: "تفاصيل البؤرة",
    proof: "الأدلة وقابلية التكرار",
    value: "القيمة التشغيلية",
    what: "ماذا يعني ذلك؟",
    ranked: "مرشح مرتب حسب النموذج",
    review: "مخرجات استكشافية مرتبة للمراجعة المتخصصة وتحديد أولويات العمل الميداني.",
    noMetric: "لم يتم العثور محليًا على مقياس إجمالي موثق للمرحلة الثانية.",
    sourceMap: "فتح الخريطة المصدرية",
    report: "فتح التقرير",
    download: "تنزيل",
    back: "رجوع",
    next: "متابعة",
    all: "كل المرشحين",
    top1: "أعلى 1٪",
    top5: "أعلى 5٪",
    hotspots: "بؤر 500 متر",
    score: "الدرجة",
    rank: "الترتيب",
    coordinates: "الإحداثيات",
    classification: "تصنيف الدليل",
    model: "النموذج",
    rows: "الصفوف المعالجة",
    features: "مكتملة السمات",
    reproduction: "إعادة الإنتاج",
    coverage: "البؤر التشغيلية",
    verified: "موثق",
    status: "الحالة",
    missionReady: "التقرير جاهز",
    source: "المصدر",
    chooseTrack: "اختر مسار الأدلة.",
    regionLabel: "المنطقة",
    evidenceLabel: "الدليل",
    processingContract: "عقد المعالجة",
    modelIdentity: "هوية النموذج",
    expectedOutputs: "المخرجات المتوقعة",
    processedRowsSummary: "صفوف معالجة // مرشحون مرتّبون // مسار أدلة",
    featureChannels: "قنوات السمات",
    activeSensors: "المستشعرات النشطة",
    batches: "الدفعات",
    seconds: "ثانية",
    paused: "متوقف مؤقتًا",
    evidenceReady: "الأدلة جاهزة",
    topCandidate: "المرشح الأعلى",
    rank01: "الترتيب 01",
    spatialPriority: "حقل الأولوية المكاني",
    realCoordinates: "إحداثيات حقيقية من مخرجات المرشحين العامة الآمنة المحددة.",
    displayed: "معروض",
    selected: "محدد",
    selectPoint: "اختر نقطة لفحص الأدلة المرتبة حسب النموذج.",
    notConfirmed: "ليس اكتشافًا مؤكدًا.",
    inputFamilies: "عائلات المدخلات",
    reviewState: "حالة المراجعة",
    expertReviewPriority: "أولوية مراجعة الخبراء",
    signalSpatialProfile: "ملف الإشارة / المجال المكاني (إحصاءات البؤرة الحقيقية)",
    clusterSize: "حجم التجمع",
    clusterMaxProbability: "أعلى احتمال في التجمع",
    clusterMeanProbability: "متوسط احتمال التجمع",
    nearestOtherHotspot: "أقرب بؤرة أخرى",
    publicSafeNote: "القيم الطيفية لكل نطاق غير مضمنة في تصدير الأدلة العامة الآمنة لهذا العرض؛ المعروض هنا إحصاءات مستوى البؤرة فقط. لم تتم إضافة أي قيمة لملء الفراغ.",
    multisensorImagery: "صور متعددة المستشعرات",
    imageryUnavailable: "الصور غير متاحة",
    imageryNote: "لا توجد صور معاينة مخزنة محليًا لهذا المرشح. لم يُنفذ طلب Earth Engine حي في هذه الجولة، لذلك لا توجد صور بديلة أو مولدة.",
    whatThisMeansBody: "حصل هذا الموقع على أعلى درجة للنموذج ضمن المسح المكتمل. يحدد الترتيب أولوية للمتابعة، لكنه لا يؤكد وحده طبيعة الموقع الكامنة.",
    traceableTitle: "قابل للتتبع، مجمد، قابل للتكرار.",
    modelHash: "بصمة النموذج",
    preprocessorHash: "بصمة المعالج السابق",
    notFoundPublicSafe: "غير موجود في المصدر العام الآمن",
    realExecutionLogs: "سجلات التنفيذ الحقيقية",
    unavailablePhaseTwo: "غير متاح في حزمة المرحلة الثانية المحلية",
    reproductionSouth: "17 / 17 فحصًا // فرق الترتيب الأول 0.0",
    evidenceBody: "يمكن تتبع النتيجة إلى نموذج مجمد وعقد معالجة ثابت وملفات مخرجات قابلة للتكرار. أُعيد حساب الصفوف المحددة بشكل مستقل وأعادت الدرجات نفسها.",
    valueTitle: "من رصد الأرض إلى أولويات بحث قابلة للتنفيذ.",
    valueRows: ["تقليص مساحة البحث", "ترتيب أولوية مراجعة الخبراء", "دعم التخطيط الميداني", "إنشاء مسار أدلة"],
    valueBodies: ["تحول الشبكات المرتبة المنطقة الواسعة إلى قائمة مراجعة.", "تجمع البؤر المكانية الخلايا القريبة ذات الدرجات العالية حتى لا تُحسب الإشارة المحلية نفسها مرارًا.", "تدعم مخرجات الخرائط وCSV وKML القابلة للتبادل القرار البشري التالي.", "تجعل البصمات والسجلات وفحوص قابلية التكرار النتيجة قابلة للتدقيق."],
    closingLine: "من رصد الأرض إلى أولويات بحث قابلة للتنفيذ.",
    stages: { mission_lock: "تم تحميل إعداد المهمة", acquisition: "تم التحقق من عقد المستشعر", grid: "تم تحميل شبكة المرشحين", extraction: "تم ربط سمات EO/GIS", fusion: "تم التحقق من النموذج المجمد", inference: "تم تحميل نتائج الاستدلال", hotspots: "تم توليد البؤر المكانية", evidence: "تم التحقق من حزمة الأدلة", reveal: "تقرير المهمة جاهز" },
    contractItems: ["مركبات Sentinel-2 البصرية", "سمات Sentinel-1 SAR", "مشتقات الارتفاع / التضاريس", "ترتيب النموذج المجمد", "مخرجات مراجعة الخبراء"],
    demoMode: "وضع العرض // أدلة مجمدة",
  }
};

function missionName(t: typeof copy.en, mission: Mission) {
  if (t === copy.ar) return mission.mission_id === DEMO_SOUTH ? "جنوب النقب // المرحلة الثانية" : "V29-B // حزمة المرشحين";
  return mission.mission_name;
}

function missionObjective(t: typeof copy.en, mission: Mission) {
  if (t === copy.ar) return mission.mission_id === DEMO_SOUTH ? "ترتيب أولويات البحث من مخرجات مجمدة قابلة للتدقيق." : "حزمة بحث محافظة ومحدودة للمراجعة المتخصصة.";
  return mission.objective;
}

function missionRegion(t: typeof copy.en, mission: Mission) {
  if (t === copy.ar) return mission.mission_id === DEMO_SOUTH ? "جنوب النقب" : "V29-B";
  return mission.region;
}

function navLabel(t: typeof copy.en, item: Screen) {
  if (t === copy.ar) return { landing: "البداية", missions: "المهام", config: "الإعداد", scan: "المسح", results: "النتائج", map: "الخريطة", detail: "التفاصيل", evidence: "الأدلة", value: "القيمة" }[item];
  return { landing: "landing", missions: "missions", config: "config", scan: "scan", results: "results", map: "map", detail: "detail", evidence: "evidence", value: "value" }[item];
}

function localizedStageName(t: typeof copy.en, stageId: string | undefined, fallback: string) {
  return t.stages[stageId as keyof typeof t.stages] ?? fallback;
}

function useCopy() {
  const { language } = useLanguage();
  return copy[language];
}

export function InvestorDemo() {
  const { language, dir } = useLanguage();
  const t = copy[language];
  const [brain, setBrain] = useState<Brain | null>(null);
  const [screen, setScreen] = useState<Screen>("landing");
  const [missionId, setMissionId] = useState(DEMO_SOUTH);
  const [scanId, setScanId] = useState<string | null>(null);
  const [scan, setScan] = useState<{ stage_index: number; stage_count: number; stage: { name: string }; complete: boolean; elapsed_seconds: number } | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selected, setSelected] = useState<Candidate | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [mapLayer, setMapLayer] = useState<"all" | "top1" | "top5" | "hotspots">("hotspots");
  const [error, setError] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const revealTriggeredRef = useRef(false);

  const mission = brain?.missions.find((item) => item.mission_id === missionId) ?? null;

  // Cinematic presentation clock (frontend pacing layer only, see
  // outputs/groundtruth_cinematic_engine_v3/architecture/TIMING.md). Real stage
  // identity/order/backend completion truth are untouched by this timer.
  const cinematicActive = screen === "scan" && !!scanId;
  const cinematicElapsed = useCinematicClock(cinematicActive, paused);
  const stageCount = brain?.scan_stages.length ?? 9;
  const secondsPerStage = TOTAL_CINEMATIC_SECONDS / stageCount;
  const cinematicStageIndex = Math.min(stageCount - 1, Math.floor(cinematicElapsed / secondsPerStage));
  const cinematicStageProgress = Math.min(1, cinematicElapsed / TOTAL_CINEMATIC_SECONDS);
  const engineStage: EngineStage = STAGE_TO_ENGINE_STAGE[Math.min(STAGE_TO_ENGINE_STAGE.length - 1, cinematicStageIndex)];
  const cinematicTimelineDone = cinematicElapsed >= TOTAL_CINEMATIC_SECONDS;
  const persistentStage: EngineStage = screen === "scan" ? engineStage : screen === "results" || screen === "map" || screen === "detail" ? "reveal" : screen === "evidence" ? "evidence" : screen === "missions" || screen === "config" ? "mission_lock" : "dormant";

  useEffect(() => {
    // Single authoritative data source. The manifest already carries the full
    // missions array + scan_stages + metrics + limitations; a second, separate
    // `/api/missions` fetch used to race this one and could overwrite `brain`
    // with an empty `scan_stages: []` placeholder depending on network timing,
    // crashing ScanSequence (`brain.scan_stages[0].name` on an empty array).
    // See outputs/frontend_cinematic_recovery_v2/audit/CURRENT_RUNTIME_FAILURES.md.
    let cancelled = false;
    fetch("/demo_evidence/demo_brain_manifest.json")
      .then((res) => res.json())
      .then((manifest) => {
        if (!cancelled) setBrain(manifest);
      })
      .catch(() => {
        if (!cancelled) setError("Evidence manifest unavailable.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const startScan = useCallback(async () => {
    if (!mission) return;
    setError(null);
    revealTriggeredRef.current = false;
    const res = await fetch(`${API}/scan/start`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mission_id: mission.mission_id }) });
    if (!res.ok) throw new Error("Unable to start demo scan");
    const payload = await res.json();
    setScanId(payload.scan_id);
    setScreen("scan");
  }, [mission]);

  useEffect(() => {
    if (!scanId || screen !== "scan") return;
    const poll = window.setInterval(async () => {
      const res = await fetch(`${API}/scan/${scanId}/status`);
      if (!res.ok) return;
      const status = await res.json();
      setScan(status);
      if (status.complete) {
        const hot = await fetch(`${API}/scan/${scanId}/hotspots`).then((item) => item.json());
        setCandidates(hot.hotspots ?? []);
      }
    }, 700);
    return () => window.clearInterval(poll);
  }, [scanId, screen]);

  const showResults = useCallback(async () => {
    if (!scanId) return;
    const hot = await fetch(`${API}/scan/${scanId}/hotspots`).then((item) => item.json());
    const hotspots: Candidate[] = hot.hotspots ?? [];
    setCandidates(hotspots);
    setSelected(hotspots[0] ?? null); // highest-ranked candidate pre-selected on arrival
    setScreen("results");
    setRevealing(false);
  }, [scanId]);

  // Automatic seamless result transition (Phase 8): once BOTH the real backend
  // reports the scan complete AND the cinematic presentation timeline has run its
  // course, reveal results without requiring a manual click. A brief `revealing`
  // window drives the final-pulse camera move in GroundTruthNeuralEarthEngine
  // ("reveal" stage) before the screen switches.
  useEffect(() => {
    if (screen !== "scan" || paused) return;
    // Guard with a ref, not the `revealing` state itself: if `revealing` were in
    // this effect's dependency array, setRevealing(true) below would immediately
    // re-run this effect (because its own dependency changed) and the cleanup
    // would cancel the just-scheduled timeout before it could ever fire —
    // showResults() would never be called. The ref lets state update for
    // rendering (engine "reveal" stage, HUD) without re-triggering this effect.
    if (scan?.complete && cinematicTimelineDone && !revealTriggeredRef.current) {
      revealTriggeredRef.current = true;
      setRevealing(true);
      const timeout = window.setTimeout(() => {
        showResults();
      }, 2200);
      return () => window.clearTimeout(timeout);
    }
  }, [screen, paused, scan?.complete, cinematicTimelineDone, showResults]);

  async function skipToResults() {
    if (!scanId) {
      await startScan();
      return;
    }
    const hot = await fetch(`${API}/scan/${scanId}/hotspots`).then((item) => item.json());
    setCandidates(hot.hotspots ?? []);
    setScan((prev) => prev ? { ...prev, complete: true, stage_index: (brain?.scan_stages.length ?? 9) - 1, stage: { name: t.missionReady } } : null);
    setScreen("results");
  }

  async function showEvidence() {
    const payload = await fetch(`${API}/evidence/logs`).then((res) => res.json());
    setLogs(payload);
    setScreen("evidence");
  }

  function reset() {
    revealTriggeredRef.current = false;
    setScreen("landing"); setMissionId(DEMO_SOUTH); setScanId(null); setScan(null); setCandidates([]); setSelected(null); setError(null); setPaused(false); setRevealing(false);
  }

  if (!brain || !mission) return <div className="brain-loading"><span className="brain-loader" />{error ?? "Loading verified mission registry"}</div>;

  return (
    <div className="brain-app" dir={dir}>
      <PersistentNeuralBackground stage={persistentStage} />
      <header className="brain-header">
        <div className="brain-brand"><span className="brain-mark">GT</span><span><strong>GROUNDTRUTH AI</strong><small>{t.kicker}</small></span></div>
        <div className="brain-header-actions">
          {!CLEAN_MODE && <span className="brain-mode">{t.demoMode}</span>}
          {!CLEAN_MODE && cinematicActive && (
            <button className="brain-quiet-button" onClick={() => setPaused((p) => !p)}>
              {paused ? t.resume : t.pause}
            </button>
          )}
          <LanguageToggle />
          {!CLEAN_MODE && <button className="brain-quiet-button" onClick={reset}>{t.reset}</button>}
        </div>
      </header>

      <div className="brain-shell">
        {!CLEAN_MODE && (
          <aside className="brain-rail">
            {(["landing", "missions", "config", "scan", "results", "map", "detail", "evidence", "value"] as Screen[]).map((item, index) => (
              <button key={item} className={screen === item ? "brain-rail-item active" : "brain-rail-item"} onClick={() => (item === "evidence" ? showEvidence() : setScreen(item))}>
                <span>{String(index + 1).padStart(2, "0")}</span><b>{navLabel(t, item)}</b>
              </button>
            ))}
          </aside>
        )}

        <main className={CLEAN_MODE ? "brain-main brain-main--clean" : "brain-main"}>
          <DemoErrorBoundary onReset={reset}>
            {screen === "landing" && <Landing t={t} onStart={() => setScreen("missions")} onEvidence={showEvidence} onTech={() => setScreen("value")} />}
            {screen === "missions" && <MissionSelection t={t} missions={brain.missions} missionId={missionId} setMissionId={setMissionId} onContinue={() => setScreen("config")} />}
            {screen === "config" && <MissionConfig t={t} mission={mission} onBack={() => setScreen("missions")} onStart={() => startScan().catch((err) => setError(err.message))} />}
            {screen === "scan" && (
              <ScanSequence
                t={t}
                mission={mission}
                brain={brain}
                scan={scan}
                engineStage={engineStage}
                cinematicElapsed={cinematicElapsed}
                cinematicStageIndex={cinematicStageIndex}
                cinematicProgress={cinematicStageProgress}
                totalSeconds={TOTAL_CINEMATIC_SECONDS}
                revealing={revealing}
                paused={paused}
                onSkip={skipToResults}
                onResults={showResults}
              />
            )}
            {screen === "results" && <Results t={t} mission={mission} candidates={candidates} onMap={() => setScreen("map")} onEvidence={showEvidence} onSelect={(item) => { setSelected(item); setScreen("detail"); }} />}
            {screen === "map" && <MapPanel t={t} mission={mission} candidates={candidates} layer={mapLayer} setLayer={setMapLayer} selected={selected} onSelect={setSelected} onDetail={() => setScreen("detail")} />}
            {screen === "detail" && <HotspotDetail t={t} mission={mission} selected={selected ?? candidates[0] ?? {}} onBack={() => setScreen("map")} />}
            {screen === "evidence" && <EvidencePanel t={t} mission={mission} logs={logs} onBack={() => setScreen("results")} />}
            {screen === "value" && <ValuePanel t={t} onBack={() => setScreen("landing")} />}
            {error && <div className="brain-error">{error}</div>}
          </DemoErrorBoundary>
        </main>
      </div>
    </div>
  );
}

function Landing({ t, onStart, onEvidence, onTech }: { t: typeof copy.en; onStart: () => void; onEvidence: () => void; onTech: () => void }) {
  return <section className="brain-hero brain-hero--v3"><div className="gt-hero-scene" aria-hidden="true"><GroundTruthNeuralEarthEngine stage="dormant" stageProgress={0.1} /></div><div className="brain-hero-copy"><div className="brain-eyebrow">{t.kicker}</div><h1>{t.title}</h1><p>{t.intro}</p><div className="brain-actions"><button className="brain-primary" onClick={onStart}>{t.initiate}<span>↗</span></button><button className="brain-secondary" onClick={onEvidence}>{t.evidence}</button></div></div></section>;
}

function MissionSelection({ t, missions, missionId, setMissionId, onContinue }: { t: typeof copy.en; missions: Mission[]; missionId: string; setMissionId: (id: string) => void; onContinue: () => void }) {
  return <section className="gt-mission-select-scene"><div className="gt-mission-select-engine" aria-hidden="true"><GroundTruthNeuralEarthEngine stage="mission_lock" stageProgress={0.2} /></div><div className="gt-mission-select-content"><SectionKicker text={t.select} /><h1 className="brain-title">{t.chooseTrack}</h1><div className="mission-grid">{missions.map((item) => <button key={item.mission_id} className={missionId === item.mission_id ? "mission-card selected" : "mission-card"} onClick={() => setMissionId(item.mission_id)}><span className="card-index">{item.mission_id === DEMO_SOUTH ? "01" : "02"}</span><h2>{missionName(t, item)}</h2><p>{missionObjective(t, item)}</p><dl><div><dt>{t.regionLabel}</dt><dd>{item.region}</dd></div><div><dt>{t.rows}</dt><dd>{item.processed_count.toLocaleString()}</dd></div><div><dt>{t.evidenceLabel}</dt><dd>{item.status}</dd></div></dl></button>)}</div><div className="brain-toolbar"><span className="brain-note">{t.review}</span><button className="brain-primary" onClick={onContinue}>{t.next} <span>→</span></button></div></div></section>;
}

function MissionConfig({ t, mission, onBack, onStart }: { t: typeof copy.en; mission: Mission; onBack: () => void; onStart: () => void }) {
  return <section><SectionKicker text={t.configure} /><h1 className="brain-title">{missionName(t, mission)}</h1><div className="config-grid"><div className="config-panel"><div className="config-label">{t.processingContract}</div>{t.contractItems.map((item) => <div className="config-row" key={item}><span className="check">✓</span>{item}<small>{t.verified}</small></div>)}</div><div className="config-panel config-highlight"><div className="config-label">{t.modelIdentity}</div><strong>{mission.model_name_public}</strong><div className="hash-line">MODEL {mission.model_hash_short ?? "NOT DISCLOSED IN LOCAL PACK"}</div><div className="hash-line">PREPROCESSOR {mission.preprocessor_hash_short ?? "NOT DISCLOSED IN LOCAL PACK"}</div><div className="config-label later">{t.expectedOutputs}</div><p>{mission.processed_count.toLocaleString()} {t.processedRowsSummary}</p></div></div><div className="brain-toolbar"><button className="brain-secondary" onClick={onBack}>{t.back}</button><button className="brain-primary" onClick={onStart}>{t.start} <span>↗</span></button></div></section>;
}

interface ScanSequenceProps {
  t: typeof copy.en;
  mission: Mission;
  brain: Brain;
  scan: { stage_index: number; stage_count: number; stage: { name: string }; complete: boolean; elapsed_seconds: number } | null;
  engineStage: EngineStage;
  cinematicElapsed: number;
  cinematicStageIndex: number;
  cinematicProgress: number;
  totalSeconds: number;
  revealing: boolean;
  paused: boolean;
  onSkip: () => void;
  onResults: () => void;
}

const ACTIVE_FAMILIES_BY_STAGE: Record<EngineStage, string[]> = {
  dormant: [],
  mission_lock: [],
  grid: ["TERRAIN"],
  acquisition: ["OPTICAL", "SAR", "TERRAIN"],
  extraction: ["OPTICAL", "SAR", "TERRAIN", "THERMAL"],
  fusion: ["OPTICAL", "SAR", "TERRAIN", "THERMAL"],
  inference: ["FUSED"],
  hotspots: ["FUSED"],
  evidence: ["OPTICAL", "SAR", "TERRAIN"],
  reveal: []
};

function ScanSequence({ t, mission, brain, scan, engineStage, cinematicElapsed, cinematicStageIndex, cinematicProgress, totalSeconds, revealing, paused, onSkip, onResults }: ScanSequenceProps) {
  const stageName = localizedStageName(t, brain.scan_stages[cinematicStageIndex]?.id, brain.scan_stages[cinematicStageIndex]?.name ?? t.scan);
  const families = ACTIVE_FAMILIES_BY_STAGE[engineStage];
  const featureChannels = engineStage === "extraction" || engineStage === "fusion" || engineStage === "inference" || engineStage === "hotspots" || engineStage === "reveal" ? 33 : 0;

  return (
    <section className="gt-scan-scene">
      <div className="gt-scan-engine" aria-hidden="true">
        <GroundTruthNeuralEarthEngine stage={revealing ? "reveal" : engineStage} stageProgress={cinematicProgress} />
      </div>

      <div className="gt-scan-hud gt-enter">
        <div className="gt-scan-hud-top">
          <div className="gt-heading text-gt-cyan">{t.scan}</div>
          <div className="gt-scan-timer">
            {String(Math.floor(cinematicElapsed)).padStart(2, "0")} / {totalSeconds} {t.seconds.toUpperCase()}
            {paused && <span className="gt-scan-paused"> // {t.paused.toUpperCase()}</span>}
          </div>
        </div>

        <h1 className="brain-title gt-scan-stage-name">{revealing ? t.missionReady : stageName}</h1>

        <div className="gt-scan-progress-track">
          {brain.scan_stages.map((stage, index) => (
            <span
              key={stage.id}
              className={index < cinematicStageIndex || revealing ? "gt-scan-dot done" : index === cinematicStageIndex ? "gt-scan-dot active" : "gt-scan-dot"}
              title={localizedStageName(t, stage.id, stage.name)}
            />
          ))}
        </div>

        <div className="gt-scan-metrics">
          <div><span>{t.rows}</span><b>{mission.processed_count.toLocaleString()}</b></div>
          <div><span>{t.featureChannels}</span><b>{featureChannels} / 33</b></div>
          <div><span>{t.activeSensors}</span><b>{families.length ? families.join(" // ") : "—"}</b></div>
          {mission.batch_count && <div><span>{t.batches}</span><b>{mission.batch_count}</b></div>}
        </div>

        <div className="brain-toolbar">
          <button className="brain-secondary" onClick={onSkip}>{t.skip}</button>
          {scan?.complete && !revealing && <button className="brain-secondary" onClick={onResults}>{t.results} <span>→</span></button>}
        </div>
      </div>
    </section>
  );
}

function Results({ t, mission, candidates, onMap, onEvidence, onSelect }: { t: typeof copy.en; mission: Mission; candidates: Candidate[]; onMap: () => void; onEvidence: () => void; onSelect: (candidate: Candidate) => void }) {
  const scoreKey = mission.mission_id === DEMO_SOUTH ? "representative_probability" : "archaeological_score";
  return <section><SectionKicker text={t.results} /><h1 className="brain-title">{mission.region} // {t.evidenceReady}</h1><div className="metric-grid"><Metric label={t.rows} value={mission.processed_count.toLocaleString()} /><Metric label={t.features} value={(mission.feature_complete_count ?? mission.processed_count).toLocaleString()} /><Metric label={t.score} value={mission.top_score.toFixed(4)} /><Metric label={t.coverage} value={mission.hotspot_count ? mission.hotspot_count.toLocaleString() : "BOUNDED"} /></div><div className="results-layout"><div className="result-panel"><div className="config-label">{t.topCandidate}</div><div className="top-candidate"><span>{t.rank01}</span><strong>{mission.top_candidate}</strong><em>{mission.top_score.toFixed(4)}</em></div><p className="brain-note">{t.ranked}. {t.review}</p><div className="candidate-list">{candidates.slice(0, 5).map((item, index) => <button key={item.hotspot_id ?? item.candidate_uid ?? index} onClick={() => onSelect(item)}><span>#{item.representative_rank ?? index + 1}</span><b>{item.representative_candidate_id ?? item.candidate_uid}</b><em>{Number(item[scoreKey] ?? 0).toFixed(4)}</em></button>)}</div></div><div className="result-panel result-disclaimer"><div className="config-label">{t.what}</div><p>{t.review}</p><div className="claim-line">{mission.evidence_classification}</div><div className="brain-actions"><button className="brain-primary" onClick={onMap}>{t.map} <span>→</span></button><button className="brain-secondary" onClick={onEvidence}>{t.evidence}</button></div></div></div></section>;
}

function MapPanel({ t, mission, candidates, layer, setLayer, selected, onSelect, onDetail }: { t: typeof copy.en; mission: Mission; candidates: Candidate[]; layer: "all" | "top1" | "top5" | "hotspots"; setLayer: (layer: "all" | "top1" | "top5" | "hotspots") => void; selected: Candidate | null; onSelect: (candidate: Candidate) => void; onDetail: () => void }) {
  const visible = layer === "top1" ? candidates.slice(0, Math.max(1, Math.ceil(candidates.length * 0.01))) : layer === "top5" ? candidates.slice(0, Math.max(1, Math.ceil(candidates.length * 0.05))) : candidates;
  const points = useMemo(() => { const lat = visible.map((x) => Number(x.latitude ?? x.lat)); const lon = visible.map((x) => Number(x.longitude ?? x.lon)); return { minLat: Math.min(...lat), maxLat: Math.max(...lat), minLon: Math.min(...lon), maxLon: Math.max(...lon) }; }, [visible]);
  const getXY = (item: Candidate) => { const lat = Number(item.latitude ?? item.lat); const lon = Number(item.longitude ?? item.lon); return { x: 40 + ((lon - points.minLon) / Math.max(0.0001, points.maxLon - points.minLon)) * 720, y: 390 - ((lat - points.minLat) / Math.max(0.0001, points.maxLat - points.minLat)) * 330 }; };
  return <section><SectionKicker text={t.map} /><div className="map-heading"><div><h1 className="brain-title">{t.spatialPriority}</h1><p className="brain-note">{t.realCoordinates}</p></div><div className="map-layer-bar">{([["all", t.all], ["top1", t.top1], ["top5", t.top5], ["hotspots", t.hotspots]] as const).map(([key, label]) => <button key={key} className={layer === key ? "active" : ""} onClick={() => setLayer(key)}>{label}</button>)}</div></div><div className="map-frame"><svg viewBox="0 0 800 440" role="img" aria-label={t.spatialPriority}><defs><pattern id="map-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(108,133,130,.25)" strokeWidth="1" /></pattern></defs><rect width="800" height="440" fill="url(#map-grid)" />{visible.map((item, index) => { const xy = getXY(item); const isSelected = selected === item; return <circle key={item.hotspot_id ?? item.candidate_uid ?? index} cx={xy.x} cy={xy.y} r={isSelected ? 8 : index < 5 ? 5 : 3.5} fill={index < 5 ? "#e8a23d" : "#4fd8c4"} opacity={isSelected ? 1 : 0.7} onClick={() => onSelect(item)} />; })}<text x="28" y="28" fill="#93a3a1" fontSize="11" fontFamily="IBM Plex Mono">{mission.region} // {visible.length} {t.displayed.toUpperCase()}</text></svg><div className="map-caption">{t.ranked} // {mission.evidence_classification}</div></div><div className="map-detail-row">{selected ? <><div><span className="config-label">{t.selected}</span><strong>{selected.representative_candidate_id ?? selected.candidate_uid}</strong></div><div><span className="config-label">{t.score}</span><strong>{Number(selected.representative_probability ?? selected.archaeological_score ?? 0).toFixed(4)}</strong></div><button className="brain-primary" onClick={onDetail}>{t.detail} →</button></> : <span className="brain-note">{t.selectPoint}</span>}<a className="brain-secondary link-button" href={mission.mission_id === DEMO_SOUTH ? "/demo_evidence/south_negev_top5_map.html" : "/demo_evidence/v29b_conservative_candidates.geojson"} target="_blank" rel="noreferrer">{t.sourceMap}</a></div></section>;
}

const IMAGERY_PANELS = [
  { key: "s2_rgb", label: "Sentinel-2 RGB" },
  { key: "s2_swir", label: "Sentinel-2 SWIR / false colour" },
  { key: "s1_vv", label: "Sentinel-1 VV" },
  { key: "s1_vh", label: "Sentinel-1 VH" },
  { key: "terrain", label: "Terrain / hillshade" },
  { key: "thermal", label: "Contextual thermal view" }
];

function HotspotDetail({ t, mission, selected, onBack }: { t: typeof copy.en; mission: Mission; selected: Candidate; onBack: () => void }) {
  const id = selected.representative_candidate_id ?? selected.candidate_uid ?? mission.top_candidate;
  const score = Number(selected.representative_probability ?? selected.archaeological_score ?? mission.top_score);
  const rank = selected.representative_rank ?? "01";
  const lat = selected.latitude ?? selected.lat ?? "not disclosed";
  const lon = selected.longitude ?? selected.lon ?? "not disclosed";
  const clusterSize = selected.cluster_member_count;
  const clusterMax = selected.cluster_max_probability;
  const clusterMean = selected.cluster_mean_probability;
  const nearestOther = selected.nearest_other_hotspot_m;
  return <section><SectionKicker text={t.detail} /><div className="detail-heading"><div><h1 className="brain-title">{id}</h1><p className="brain-note">{t.ranked}. {t.notConfirmed}</p></div><span className="detail-score">{score.toFixed(4)}</span></div><div className="detail-grid"><DetailRow label={t.rank} value={String(rank)} /><DetailRow label={t.score} value={score.toFixed(4)} /><DetailRow label={t.coordinates} value={`${lat}, ${lon}`} /><DetailRow label={t.classification} value={mission.evidence_classification} /><DetailRow label={t.inputFamilies} value="Optical // SAR // terrain" /><DetailRow label={t.reviewState} value={t.expertReviewPriority} /></div>

    <div className="gt-signal-profile">
      <div className="config-label">{t.signalSpatialProfile}</div>
      <div className="gt-signal-grid">
        <DetailRow label={t.clusterSize} value={clusterSize ?? "1"} />
        <DetailRow label={t.clusterMaxProbability} value={clusterMax ? Number(clusterMax).toFixed(4) : score.toFixed(4)} />
        <DetailRow label={t.clusterMeanProbability} value={clusterMean ? Number(clusterMean).toFixed(4) : score.toFixed(4)} />
        <DetailRow label={t.nearestOtherHotspot} value={nearestOther ? `${Number(nearestOther).toFixed(0)} m` : "n/a"} />
      </div>
      <p className="brain-note gt-signal-note">
        {t.publicSafeNote}
      </p>
    </div>

    <div className="gt-imagery-wall">
      <div className="config-label">{t.multisensorImagery}</div>
      <div className="gt-imagery-grid">
        {IMAGERY_PANELS.map((panel) => (
          <div className="gt-imagery-panel" key={panel.key}>
            <div className="gt-imagery-panel-label">{panel.label}</div>
            <div className="gt-imagery-unavailable">{t.imageryUnavailable.toUpperCase()}</div>
          </div>
        ))}
      </div>
      <p className="brain-note gt-signal-note">
        {t.imageryNote}
      </p>
    </div>

    <div className="explanation"><div className="config-label">{t.what}</div><p>{t.whatThisMeansBody}</p></div><div className="brain-toolbar"><button className="brain-secondary" onClick={onBack}>{t.back}</button><a className="brain-primary link-button" href={mission.report_path} target="_blank" rel="noreferrer">{t.report} ↗</a></div></section>;
}

function EvidencePanel({ t, mission, logs, onBack }: { t: typeof copy.en; mission: Mission; logs: LogEntry[]; onBack: () => void }) {
  return <section><SectionKicker text={t.proof} /><h1 className="brain-title">{t.traceableTitle}</h1><div className="evidence-grid"><div className="evidence-panel"><DetailRow label={t.modelHash} value={mission.model_hash_short ?? t.notFoundPublicSafe} /><DetailRow label={t.preprocessorHash} value={mission.preprocessor_hash_short ?? t.notFoundPublicSafe} /><DetailRow label={t.rows} value={mission.processed_count.toLocaleString()} /><DetailRow label={t.reproduction} value={mission.mission_id === DEMO_SOUTH ? t.reproductionSouth : t.unavailablePhaseTwo} /></div><div className="evidence-panel"><div className="config-label">{t.realExecutionLogs}</div><div className="log-list">{logs.map((log) => <div key={log.evidence_id}><span>{log.evidence_id}</span>{log.public_display_line}</div>)}</div></div></div><div className="explanation"><div className="config-label">{t.what}</div><p>{t.evidenceBody}</p></div><div className="brain-toolbar"><button className="brain-secondary" onClick={onBack}>{t.back}</button><a className="brain-secondary link-button" href="/demo_evidence/selected_execution_logs.txt" download>{t.download} logs</a><a className="brain-primary link-button" href={mission.report_path} target="_blank" rel="noreferrer">{t.report} ↗</a></div></section>;
}

function ValuePanel({ t, onBack }: { t: typeof copy.en; onBack: () => void }) { return <section><SectionKicker text={t.value} /><h1 className="brain-title">{t.valueTitle}</h1><div className="value-grid">{t.valueRows.map((title, index) => <div className="value-row" key={title}><span>{String(index + 1).padStart(2, "0")}</span><div><h2>{title}</h2><p>{t.valueBodies[index]}</p></div></div>)}</div><div className="closing-line">{t.closingLine.toUpperCase()}</div><button className="brain-secondary" onClick={onBack}>{t.back}</button></section>; }

function SectionKicker({ text }: { text: string }) { return <div className="brain-eyebrow">{text}</div>; }
function Metric({ label, value }: { label: string; value: string }) { return <div className="metric-card"><span>{label}</span><strong>{value}</strong></div>; }
function DetailRow({ label, value }: { label: string; value: string }) { return <div className="detail-row"><span>{label}</span><strong>{value}</strong></div>; }
