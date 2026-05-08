import React, { useState, useMemo, useEffect } from 'react';
import {
  ChevronRight, ChevronDown, ArrowLeft, Building2, GraduationCap, CalendarDays,
  BookOpen, Layers, User, ArrowUpRight, Search, CircleCheck, Clock,
  Target, FileText, Award, BarChart3, Calendar, MapPin, TrendingUp,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, AreaChart, Area,
} from 'recharts';
import { api } from './services/api';

// ==================== THEME ====================
const C = {
  ink: '#111827', ink2: '#1F2937', slate: '#4B5563', mute: '#9CA3AF', faint: '#D1D5DB',
  bg: '#F8FAFC', bgSoft: '#F1F5F9', surface: '#FFFFFF', border: '#E5E7EB', borderSoft: '#F3F4F6',
  accent: '#0F766E', accent2: '#0D5F58', accentSoft: '#CCFBF1', accentBg: '#F0FDFA',
  success: '#15803D', successSoft: '#DCFCE7',
  warn: '#B45309',   warnSoft: '#FEF3C7',
  danger: '#B91C1C', dangerSoft: '#FEE2E2',
};

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
  body, .ui {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
    font-feature-settings: 'cv02', 'cv03', 'cv04', 'cv11';
  }
  .tab-num { font-variant-numeric: tabular-nums; }
  @keyframes screenIn { 0% { opacity:0; transform:translateY(8px);} 100%{opacity:1;transform:translateY(0);} }
  .screen-in { animation: screenIn 320ms cubic-bezier(0.16,1,0.3,1) both; }
  @keyframes riseIn { 0%{opacity:0;transform:translateY(6px);}100%{opacity:1;transform:translateY(0);} }
  .rise { opacity:0; animation: riseIn 380ms cubic-bezier(0.16,1,0.3,1) forwards; }
  .lift { transition: transform 200ms cubic-bezier(0.16,1,0.3,1), border-color 180ms ease, box-shadow 200ms ease; }
  .lift:hover { transform: translateY(-2px); border-color:${C.faint}; box-shadow:0 6px 20px -8px rgba(15,23,42,.10),0 2px 6px -2px rgba(15,23,42,.05); }
  .lift:active { transform:translateY(0); transition-duration:60ms; }
  .row { transition: background 160ms ease; }
  .row:hover { background: ${C.bgSoft}; }
  @keyframes barFill { 0%{transform:scaleX(0);}100%{transform:scaleX(var(--bar));} }
  .bar-fill { transform-origin:left; animation:barFill 700ms cubic-bezier(0.16,1,0.3,1) both; animation-delay:100ms; }
  @keyframes pulse { 0%,100%{box-shadow:0 0 0 0 rgba(15,118,110,.45);}50%{box-shadow:0 0 0 6px rgba(15,118,110,0);} }
  .pulse { animation: pulse 1800ms ease-in-out infinite; }
  .pill { transition:all 160ms ease; cursor:pointer; user-select:none; }
  .pill:hover { background:${C.bgSoft}; }
  .back-btn { transition:all 200ms ease; cursor:pointer; }
  .back-btn:hover { background:${C.bgSoft}; border-color:${C.faint}; }
  .back-btn:hover svg { transform:translateX(-2px); }
  .back-btn svg { transition:transform 200ms ease; }
  .dd-menu { animation: ddIn 180ms cubic-bezier(0.16,1,0.3,1) both; }
  @keyframes ddIn { 0%{opacity:0;transform:translateY(-4px) scale(0.98);}100%{opacity:1;transform:translateY(0) scale(1);} }
  .tab { transition: color 160ms ease, border-color 160ms ease; cursor:pointer; }
  @keyframes spin { 0%{transform:rotate(0deg);}100%{transform:rotate(360deg);} }
  @keyframes skel { 0%,100%{opacity:1;}50%{opacity:.45;} }
  .skel { animation: skel 1.6s ease-in-out infinite; background:${C.borderSoft}; border-radius:4px; }
  button:focus-visible,[role=button]:focus-visible { outline:2px solid ${C.accent}; outline-offset:2px; }
`;

// ==================== CUSTOM HOOK ====================
function useApi(fetchFn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  useEffect(() => {
    let cancelled = false;
    setState({ data: null, loading: true, error: null });
    fetchFn()
      .then(data  => { if (!cancelled) setState({ data, loading: false, error: null }); })
      .catch(err  => { if (!cancelled) setState({ data: null, loading: false, error: err.message }); });
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

// ==================== HELPERS ====================
const healthColor = (h) => h === 'good' ? C.success : h === 'warn' ? C.warn : C.danger;
const healthBg    = (h) => h === 'good' ? C.successSoft : h === 'warn' ? C.warnSoft : C.dangerSoft;
const healthLabel = (h) => h === 'good' ? 'Healthy' : h === 'warn' ? 'Watch' : 'Critical';
const scoreToHealth = (n) => n >= 75 ? 'good' : n >= 55 ? 'warn' : 'bad';

// ==================== ANIMATED NUMBER ====================
const AnimatedNum = ({ value, decimals = 0, duration = 800, suffix = '' }) => {
  const [n, setN] = useState(0);
  useEffect(() => {
    const start = performance.now();
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(value * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else setN(value);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  const display = decimals > 0 ? n.toFixed(decimals) : Math.round(n).toLocaleString();
  return <span className="tab-num">{display}{suffix}</span>;
};

// ==================== ATOMS ====================
const Pad = ({ children, style = {} }) => (
  <div style={{ padding: '0 48px', maxWidth: 1400, margin: '0 auto', ...style }}>{children}</div>
);

const Card = ({ children, style = {}, hover = false, onClick, delay = 0 }) => (
  <div onClick={onClick} className={`${hover ? 'lift' : ''} rise`}
    style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10,
      cursor: onClick ? 'pointer' : 'default', animationDelay: `${delay}ms`, ...style }}>
    {children}
  </div>
);

const Badge = ({ children, kind = 'neutral' }) => {
  const palettes = {
    good:    { bg: C.successSoft, fg: C.success },
    warn:    { bg: C.warnSoft,    fg: C.warn    },
    bad:     { bg: C.dangerSoft,  fg: C.danger  },
    accent:  { bg: C.accentSoft,  fg: C.accent2 },
    neutral: { bg: C.bgSoft,      fg: C.slate   },
  };
  const p = palettes[kind] || palettes.neutral;
  return (
    <span style={{ background: p.bg, color: p.fg, padding: '3px 9px', borderRadius: 6,
      fontSize: 11, fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: 4, letterSpacing: 0.1 }}>
      {children}
    </span>
  );
};

const Metric = ({ label, value, suffix, kind, hint, large = false, decimals = 0 }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
    <div style={{ fontSize: 12, color: C.slate, fontWeight: 500 }}>{label}</div>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
      <span style={{ fontSize: large ? 38 : 26, lineHeight: 1.1, color: kind ? healthColor(kind) : C.ink,
        fontWeight: 600, letterSpacing: -0.5 }}>
        {typeof value === 'number'
          ? <AnimatedNum value={value} decimals={decimals} duration={700} />
          : <span>{value}</span>}
      </span>
      {suffix && <span style={{ fontSize: large ? 18 : 14, color: C.slate, fontWeight: 500 }}>{suffix}</span>}
    </div>
    {hint && <div style={{ fontSize: 12, color: C.mute }}>{hint}</div>}
  </div>
);

const SectionTitle = ({ children, sub }) => (
  <div style={{ marginBottom: 16 }}>
    <h2 style={{ fontSize: 18, color: C.ink, margin: 0, fontWeight: 600, letterSpacing: -0.2 }}>{children}</h2>
    {sub && <div style={{ fontSize: 13, color: C.slate, marginTop: 4 }}>{sub}</div>}
  </div>
);

const ProgressLine = ({ value, max = 100, color = C.accent, height = 4, delay = 100 }) => {
  const ratio = Math.min(1, (value ?? 0) / max);
  return (
    <div style={{ background: C.borderSoft, height, borderRadius: 999, overflow: 'hidden' }}>
      <div className="bar-fill" style={{ background: color, height: '100%', width: '100%',
        '--bar': ratio, animationDelay: `${delay}ms` }} />
    </div>
  );
};

// ==================== LOADING / ERROR ====================
const Loader = ({ label = 'Loading data…' }) => (
  <Pad style={{ paddingTop: 80 }}>
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
      <div style={{ width: 26, height: 26, borderRadius: 999,
        border: `2.5px solid ${C.accent}`, borderTopColor: 'transparent',
        animation: 'spin 0.75s linear infinite' }} />
      <span style={{ fontSize: 13, color: C.slate }}>{label}</span>
    </div>
  </Pad>
);

const ErrorState = ({ message, onRetry }) => (
  <Pad style={{ paddingTop: 80 }}>
    <div style={{ maxWidth: 420, margin: '0 auto', textAlign: 'center' }}>
      <div style={{ fontSize: 14, color: C.danger, fontWeight: 600, marginBottom: 8 }}>Failed to load data</div>
      <div style={{ fontSize: 12, color: C.slate, marginBottom: 16 }}>{message}</div>
      {onRetry && (
        <button onClick={onRetry} style={{ padding: '8px 18px', background: C.surface,
          border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 13,
          color: C.slate, cursor: 'pointer', fontFamily: 'inherit' }}>
          Try again
        </button>
      )}
    </div>
  </Pad>
);

// Inline skeleton block
const Skel = ({ h = 14, w = '100%', mb = 0 }) => (
  <div className="skel" style={{ height: h, width: w, marginBottom: mb }} />
);

// ==================== STEP INDICATOR ====================
const STEPS = [
  { key: 'L1', label: 'Universities', icon: Building2 },
  { key: 'L2', label: 'Batch',        icon: GraduationCap },
  { key: 'L3', label: 'Semester',     icon: CalendarDays  },
  { key: 'L4', label: 'Subjects',     icon: BookOpen      },
  { key: 'L5', label: 'Subject',      icon: BarChart3     },
  { key: 'L6', label: 'Section',      icon: Layers        },
  { key: 'L7', label: 'Student',      icon: User          },
];

const StepIndicator = ({ depth }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
    {STEPS.map((s, i) => {
      const active = i <= depth, current = i === depth;
      const Icon = s.icon;
      return (
        <React.Fragment key={s.key}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6,
            opacity: active ? 1 : 0.45, transition: 'opacity 300ms ease' }}>
            <div className={current ? 'pulse' : ''} style={{ width: 20, height: 20, borderRadius: 999,
              background: current ? C.accent : (active ? C.accentBg : 'transparent'),
              border: active && !current ? `1px solid ${C.accent}` : current ? 'none' : `1px dashed ${C.faint}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 300ms ease', flexShrink: 0 }}>
              <Icon size={10} color={current ? C.surface : (active ? C.accent : C.mute)} />
            </div>
            <span style={{ fontSize: 11, color: current ? C.ink : C.slate,
              fontWeight: current ? 600 : 500, whiteSpace: 'nowrap' }}>{s.label}</span>
          </div>
          {i < STEPS.length - 1 && (
            <div style={{ width: 12, height: 1, margin: '0 8px',
              background: i < depth ? C.accent : C.faint,
              transition: 'background 300ms ease', flexShrink: 0 }} />
          )}
        </React.Fragment>
      );
    })}
  </div>
);

// ==================== BACK BUTTON ====================
const BackButton = ({ label, onClick }) => (
  <button onClick={onClick} className="back-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '7px 12px 7px 10px', background: C.surface, border: `1px solid ${C.border}`,
    borderRadius: 8, fontSize: 13, color: C.slate, fontWeight: 500, fontFamily: 'inherit' }}>
    <ArrowLeft size={14} /> {label}
  </button>
);

// ==================== TOPBAR ====================
const SmartBreadcrumb = ({ path, onJump }) => {
  const [expanded, setExpanded] = useState(false);
  const shouldCollapse = path.length > 4 && !expanded;

  const renderItem = (p, i, isLast) => (
    <button key={i} onClick={() => onJump(i)} className="pill" style={{ background: 'none', border: 'none',
      padding: '4px 8px', borderRadius: 6, cursor: 'pointer', color: isLast ? C.ink : C.slate,
      fontSize: 13, fontFamily: 'inherit', fontWeight: isLast ? 600 : 500,
      maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
      {p.name || p.title || p.id}
    </button>
  );
  const sep = (k) => <ChevronRight key={k} size={13} color={C.mute} style={{ flexShrink: 0 }} />;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: C.slate, fontSize: 13,
      flex: 1, minWidth: 0, overflow: 'hidden' }}>
      <button onClick={() => onJump(-1)} className="pill" style={{ background: 'none', border: 'none',
        padding: '4px 8px', borderRadius: 6, cursor: 'pointer', color: C.slate,
        fontSize: 13, fontFamily: 'inherit', fontWeight: 500, flexShrink: 0 }}>
        Universities
      </button>
      {path.length > 0 && sep('s0')}
      {shouldCollapse ? (
        <>
          {renderItem(path[0], 0, false)}{sep('s1')}
          <button onClick={() => setExpanded(true)} style={{ padding: '4px 8px', borderRadius: 6,
            border: `1px solid ${C.border}`, background: C.surface, cursor: 'pointer',
            color: C.slate, fontSize: 12, fontFamily: 'inherit', fontWeight: 500, flexShrink: 0 }}>…</button>
          {sep('s2')}{renderItem(path[path.length - 2], path.length - 2, false)}
          {sep('s3')}{renderItem(path[path.length - 1], path.length - 1, true)}
        </>
      ) : (
        path.map((p, i) => (
          <React.Fragment key={i}>
            {i > 0 && sep(`s${i}`)}
            {renderItem(p, i, i === path.length - 1)}
          </React.Fragment>
        ))
      )}
    </div>
  );
};

const TopBar = ({ path, onJump }) => {
  const hasPath = path.length > 0;
  return (
    <div style={{ background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)', borderBottom: `1px solid ${C.border}`,
      position: 'sticky', top: 0, zIndex: 50 }}>
      <Pad>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '12px 0', gap: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
            <div style={{ width: 30, height: 30, background: C.ink, borderRadius: 7,
              display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={14} color={C.surface} strokeWidth={2.5} />
            </div>
            <div style={{ fontSize: 14, color: C.ink, fontWeight: 600, letterSpacing: -0.2, lineHeight: 1.2 }}>
              NxtWave Analytics
              <span style={{ marginLeft: 8, fontSize: 11, color: C.mute, fontWeight: 500 }}>University Insights</span>
            </div>
          </div>
          <div style={{ flex: 1, display: 'flex', justifyContent: 'center', minWidth: 0, overflow: 'hidden' }}>
            <StepIndicator depth={path.length} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 12px',
              border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 13, color: C.mute,
              background: C.surface, minWidth: 200 }}>
              <Search size={14} /><span>Search…</span>
              <span style={{ fontSize: 11, color: C.mute, marginLeft: 'auto', fontFamily: 'monospace',
                padding: '1px 5px', background: C.bgSoft, borderRadius: 3 }}>⌘K</span>
            </div>
            <div style={{ width: 30, height: 30, borderRadius: 999, background: C.accent, color: C.surface,
              fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600 }}>
              NW
            </div>
          </div>
        </div>
        {hasPath && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12,
            padding: '10px 0', borderTop: `1px solid ${C.borderSoft}` }}>
            <BackButton
              label={path.length === 1 ? 'All Universities' : (path[path.length - 2]?.name || path[path.length - 2]?.title || 'Back')}
              onClick={() => onJump(path.length - 2)}
            />
            <div style={{ width: 1, height: 18, background: C.border, flexShrink: 0 }} />
            <SmartBreadcrumb path={path} onJump={onJump} />
          </div>
        )}
      </Pad>
    </div>
  );
};

// ==================== L1: UNIVERSITIES ====================
const UniversitiesView = ({ onSelect }) => {
  const [filter, setFilter] = useState('all');
  const { data: universities, loading, error } = useApi(api.getUniversities, []);

  const filtered = useMemo(() => {
    if (!universities) return [];
    return filter === 'all' ? universities
      : universities.filter((u) => u.batchNums.includes(parseInt(filter)));
  }, [filter, universities]);

  const totals = useMemo(() => ({
    students:     filtered.reduce((a, u) => a + u.students, 0),
    planned:      filtered.reduce((a, u) => a + u.planned,  0),
    delivered:    filtered.reduce((a, u) => a + u.delivered, 0),
    avgAdherence: filtered.length
      ? +(filtered.reduce((a, u) => a + u.adherence, 0) / filtered.length).toFixed(1)
      : 0,
  }), [filtered]);

  if (loading) return <Loader label="Loading universities…" />;
  if (error)   return <ErrorState message={error} />;

  return (
    <Pad>
      <div style={{ padding: '36px 0 24px' }}>
        <div style={{ fontSize: 12, color: C.accent, fontWeight: 600, marginBottom: 8, letterSpacing: 0.2 }}>
          Network Overview
        </div>
        <h1 style={{ fontSize: 32, color: C.ink, margin: '0 0 8px', lineHeight: 1.15, fontWeight: 600, letterSpacing: -0.6 }}>
          {universities.length} partner universities
        </h1>
        <p style={{ color: C.slate, fontSize: 14, maxWidth: 580, margin: 0, lineHeight: 1.5 }}>
          Drill from the network down to a single learner. Click a university to descend.
        </p>
      </div>

      {/* Batch filter pills */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {['all','2','3','4'].map((b) => {
          const active = filter === b;
          const count  = b === 'all' ? universities.length
            : universities.filter(u => u.batchNums.includes(parseInt(b))).length;
          const batchMeta = { '2':'2024 — 2028','3':'2025 — 2029','4':'2026 — 2030' };
          const label = b === 'all' ? 'All Batches' : `Batch ${b} · ${batchMeta[b]}`;
          return (
            <button key={b} onClick={() => setFilter(b)} className="pill" style={{
              padding: '8px 14px', borderRadius: 8, fontFamily: 'inherit',
              border: `1px solid ${active ? C.ink : C.border}`,
              background: active ? C.ink : C.surface,
              color: active ? C.surface : C.ink, fontSize: 13, fontWeight: 500 }}>
              {label} <span style={{ marginLeft: 6, opacity: 0.6, fontSize: 12 }}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* Summary card */}
      <Card style={{ padding: 24, marginBottom: 28 }} delay={100}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 28 }}>
          <Metric label="Total Learners"  value={totals.students}     large hint={`${filtered.length} partnerships`} />
          <Metric label="Sessions Planned" value={totals.planned}     large hint={`${totals.delivered.toLocaleString()} delivered`} />
          <Metric label="Avg Adherence"   value={totals.avgAdherence} decimals={1} suffix="%" large kind={scoreToHealth(totals.avgAdherence)} />
          <Metric label="Active Batches"  value={filtered.reduce((a,u)=>a+u.batchNums.length,0)} large hint={`${filtered.filter(u=>u.health==='good').length} healthy`} />
        </div>
      </Card>

      <SectionTitle sub={`${filtered.length} shown`}>Universities</SectionTitle>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12 }}>
        {filtered.map((u, idx) => (
          <Card key={u.code} hover onClick={() => onSelect(u)} delay={150 + idx * 25}
            style={{ padding: 18, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: healthColor(u.health) }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div style={{ flex: 1, paddingLeft: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                  <Badge kind={u.health}>{healthLabel(u.health)}</Badge>
                  {u.batchNums.map((bn) => <Badge key={bn} kind="accent">B{bn}</Badge>)}
                </div>
                <h3 style={{ fontSize: 16, color: C.ink, margin: '0 0 3px', fontWeight: 600, lineHeight: 1.3, letterSpacing: -0.1 }}>{u.name}</h3>
                <div style={{ fontSize: 12, color: C.mute, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <MapPin size={11} />{u.city}
                </div>
              </div>
              <ArrowUpRight size={16} color={C.mute} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12,
              paddingTop: 12, borderTop: `1px solid ${C.borderSoft}`, paddingLeft: 8 }}>
              {[
                { label: 'Students',   val: u.students.toLocaleString(), color: C.ink },
                { label: 'Batches',    val: u.batchNums.length, color: C.ink },
                { label: 'Adherence',  val: `${u.adherence}%`, color: healthColor(u.health) },
                { label: 'Completion', val: `${u.completion}%`, color: C.ink },
              ].map((m) => (
                <div key={m.label}>
                  <div style={{ fontSize: 11, color: C.mute, marginBottom: 2 }}>{m.label}</div>
                  <div className="tab-num" style={{ fontSize: 16, color: m.color, fontWeight: 600 }}>{m.val}</div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 10, paddingLeft: 8 }}>
              <ProgressLine value={u.delivered} max={u.planned} color={healthColor(u.health)} delay={300 + idx * 25} />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5, fontSize: 11, color: C.mute }}>
                <span>{u.delivered.toLocaleString()} delivered</span>
                <span>of {u.planned.toLocaleString()}</span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </Pad>
  );
};

// ==================== L2: BATCHES ====================
const BatchesView = ({ university, onSelect }) => {
  const { data: batches, loading, error } = useApi(
    () => api.getBatches(university.code), [university.code]);

  if (loading) return <Loader label="Loading batches…" />;
  if (error)   return <ErrorState message={error} />;

  return (
    <Pad>
      <div style={{ padding: '32px 0 20px' }}>
        <div style={{ fontSize: 12, color: C.accent, fontWeight: 600, marginBottom: 8 }}>Academic Batches</div>
        <h1 style={{ fontSize: 28, color: C.ink, margin: '0 0 6px', lineHeight: 1.2, fontWeight: 600, letterSpacing: -0.4 }}>
          {university.name}
        </h1>
        <div style={{ display: 'flex', gap: 12, color: C.slate, fontSize: 13, alignItems: 'center' }}>
          <span>{university.code}</span><span>·</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={12} />{university.city}</span>
          <span>·</span><Badge kind={university.health}>{healthLabel(university.health)}</Badge>
        </div>
      </div>

      <Card style={{ padding: 24, marginBottom: 24 }} delay={100}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 24 }}>
          <Metric label="Learners"           value={university.students}  />
          <Metric label="Sessions Planned"   value={university.planned}   />
          <Metric label="Sessions Delivered" value={university.delivered} />
          <Metric label="Adherence"  value={university.adherence}  decimals={1} suffix="%" kind={scoreToHealth(university.adherence)} />
          <Metric label="Deviation"  value={university.deviation}  decimals={1} suffix="%" kind={university.deviation > 25 ? 'bad' : 'warn'} />
        </div>
      </Card>

      <SectionTitle sub={`${batches.length} active`}>Select a batch</SectionTitle>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12 }}>
        {batches.map((b, idx) => {
          const semProgress = (b.currentSem / b.totalSems) * 100;
          return (
            <Card key={b.id} hover onClick={() => onSelect(b)} delay={150 + idx * 60} style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                    {b.isNew && <Badge kind="accent">New intake</Badge>}
                    <Badge kind="neutral">Sem {b.currentSem}/{b.totalSems}</Badge>
                    <Badge kind="neutral">{b.delivery}</Badge>
                  </div>
                  <h3 style={{ fontSize: 17, color: C.ink, margin: '0 0 3px', fontWeight: 600, letterSpacing: -0.1 }}>{b.name}</h3>
                  <div style={{ fontSize: 13, color: C.slate }}>{b.program} · {b.stage}</div>
                </div>
                <ArrowUpRight size={16} color={C.mute} />
              </div>
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12, color: C.slate }}>
                  <span>Program progress</span>
                  <span className="tab-num" style={{ fontWeight: 500 }}>{semProgress.toFixed(0)}%</span>
                </div>
                <ProgressLine value={semProgress} color={C.ink} delay={300 + idx * 60} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12,
                paddingTop: 14, borderTop: `1px solid ${C.borderSoft}` }}>
                {[
                  { label: 'Students',   val: b.students,                    color: C.ink },
                  { label: 'Sections',   val: b.sections,                    color: C.ink },
                  { label: 'Adherence',  val: `${b.adherence}%`,             color: healthColor(scoreToHealth(b.adherence)) },
                  { label: 'Completion', val: `${b.completion}%`,            color: C.ink },
                ].map((m) => (
                  <div key={m.label}>
                    <div style={{ fontSize: 11, color: C.mute }}>{m.label}</div>
                    <div className="tab-num" style={{ fontSize: 15, color: m.color, fontWeight: 600 }}>{m.val}</div>
                  </div>
                ))}
              </div>
            </Card>
          );
        })}
      </div>
    </Pad>
  );
};

// ==================== L3: SEMESTERS ====================
const SemestersView = ({ batch, onSelect }) => {
  const { data: sems, loading, error } = useApi(
    () => api.getSemesters(batch.id), [batch.id]);

  if (loading) return <Loader label="Loading semesters…" />;
  if (error)   return <ErrorState message={error} />;

  return (
    <Pad>
      <div style={{ padding: '32px 0 20px' }}>
        <div style={{ fontSize: 12, color: C.accent, fontWeight: 600, marginBottom: 8 }}>Semester Timeline</div>
        <h1 style={{ fontSize: 26, color: C.ink, margin: '0 0 6px', fontWeight: 600, letterSpacing: -0.3 }}>{batch.name}</h1>
        <div style={{ color: C.slate, fontSize: 13 }}>
          {batch.program} · {batch.students} students · {batch.sections} sections · {batch.delivery}
        </div>
      </div>

      <SectionTitle sub="select an active or completed semester">Timeline</SectionTitle>

      <div style={{ position: 'relative' }}>
        <div style={{ position: 'absolute', left: 22, top: 22, bottom: 22, width: 1, background: C.border }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {sems.map((s, idx) => {
            const dotColor = s.status === 'completed' ? C.success : s.status === 'active' ? C.accent : C.mute;
            return (
              <Card key={s.id} hover={s.status !== 'upcoming'}
                onClick={() => s.status !== 'upcoming' && onSelect(s)}
                delay={100 + idx * 70}
                style={{ padding: 18, marginLeft: 44, position: 'relative', opacity: s.status === 'upcoming' ? 0.5 : 1 }}>
                <div className={s.status === 'active' ? 'pulse' : ''} style={{ position: 'absolute', left: -33, top: 22,
                  width: 22, height: 22, borderRadius: 999, background: C.surface, border: `2px solid ${dotColor}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {s.status === 'completed' && <CircleCheck size={10} color={C.success} fill={C.successSoft} strokeWidth={2.5} />}
                  {s.status === 'active'    && <div style={{ width: 7, height: 7, borderRadius: 999, background: C.accent }} />}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <Badge kind={s.status === 'completed' ? 'good' : s.status === 'active' ? 'accent' : 'neutral'}>
                        {s.status === 'active' && <Clock size={10} />}
                        {s.status === 'completed' ? 'Completed' : s.status === 'active' ? 'In progress' : 'Upcoming'}
                      </Badge>
                    </div>
                    <h4 style={{ fontSize: 18, color: C.ink, margin: '0 0 3px', fontWeight: 600, letterSpacing: -0.2 }}>{s.name}</h4>
                    <div style={{ fontSize: 13, color: C.slate }}>{s.start} — {s.end} · {s.courses} courses</div>
                  </div>
                  {s.adherence !== null && (
                    <div style={{ display: 'flex', gap: 32, alignItems: 'center' }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 11, color: C.mute }}>Adherence</div>
                        <div className="tab-num" style={{ fontSize: 22, color: healthColor(scoreToHealth(s.adherence)), fontWeight: 600 }}>
                          <AnimatedNum value={s.adherence} decimals={1} suffix="%" />
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 11, color: C.mute }}>Completion</div>
                        <div className="tab-num" style={{ fontSize: 22, color: C.ink, fontWeight: 600 }}>
                          <AnimatedNum value={s.completion} decimals={1} suffix="%" />
                        </div>
                      </div>
                      <ChevronRight size={16} color={C.mute} />
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </Pad>
  );
};

// ==================== L4: SUBJECTS ====================
const SubjectsView = ({ semester, onSelect }) => {
  const { data: subs, loading, error } = useApi(
    () => api.getSubjects(semester.id), [semester.id]);

  if (loading) return <Loader label="Loading subjects…" />;
  if (error)   return <ErrorState message={error} />;

  return (
    <Pad>
      <div style={{ padding: '32px 0 20px' }}>
        <div style={{ fontSize: 12, color: C.accent, fontWeight: 600, marginBottom: 8 }}>Subjects in Semester</div>
        <h1 style={{ fontSize: 26, color: C.ink, margin: '0 0 6px', fontWeight: 600, letterSpacing: -0.3 }}>{semester.name}</h1>
        <div style={{ color: C.slate, fontSize: 13 }}>{semester.start} — {semester.end} · {subs.length} courses</div>
      </div>

      <SectionTitle sub="adherence vs. content engagement">Course matrix</SectionTitle>

      <Card style={{ overflow: 'hidden' }} delay={100}>
        <div style={{ display: 'grid', gridTemplateColumns: '36px 2.4fr 1fr 1fr 1.1fr 1.1fr 1fr 30px',
          padding: '12px 20px', borderBottom: `1px solid ${C.border}`, background: C.bgSoft }}>
          {['#','Course','Category','Sessions','Adherence','Completion','Quiz pass',''].map((h, i) => (
            <div key={i} style={{ fontSize: 11, color: C.slate, fontWeight: 600 }}>{h}</div>
          ))}
        </div>
        {subs.map((c, idx) => (
          <div key={c.id} onClick={() => onSelect(c)} className="row rise" style={{
            display: 'grid', gridTemplateColumns: '36px 2.4fr 1fr 1fr 1.1fr 1.1fr 1fr 30px',
            padding: '14px 20px', borderBottom: idx < subs.length - 1 ? `1px solid ${C.borderSoft}` : 'none',
            cursor: 'pointer', alignItems: 'center', animationDelay: `${150 + idx * 40}ms` }}>
            <div className="tab-num" style={{ fontSize: 12, color: C.mute, fontWeight: 500 }}>{String(idx+1).padStart(2,'0')}</div>
            <div>
              <div style={{ fontSize: 14, color: C.ink, fontWeight: 500, marginBottom: 2 }}>{c.title}</div>
              <div style={{ fontSize: 11, color: C.mute, fontWeight: 500 }}>{c.code}</div>
            </div>
            <div><Badge kind="neutral">{c.category}</Badge></div>
            <div className="tab-num" style={{ fontSize: 13, color: C.ink, fontWeight: 500 }}>
              {c.delivered}<span style={{ color: C.mute }}>/{c.planned}</span>
            </div>
            <div>
              <div className="tab-num" style={{ fontSize: 13, color: healthColor(scoreToHealth(c.adherence)), fontWeight: 600, marginBottom: 4 }}>{c.adherence}%</div>
              <ProgressLine value={c.adherence} color={healthColor(scoreToHealth(c.adherence))} height={3} delay={300 + idx * 40} />
            </div>
            <div>
              <div className="tab-num" style={{ fontSize: 13, color: C.ink, fontWeight: 600, marginBottom: 4 }}>{c.completion}%</div>
              <ProgressLine value={c.completion} color={C.ink} height={3} delay={350 + idx * 40} />
            </div>
            <div className="tab-num" style={{ fontSize: 13, color: scoreToHealth(c.quizPass) === 'good' ? C.success : C.warn, fontWeight: 600 }}>{c.quizPass}%</div>
            <ChevronRight size={14} color={C.mute} />
          </div>
        ))}
      </Card>
    </Pad>
  );
};

// ==================== UNIT COMPLETION PANEL ====================
const UnitCompletionPanel = ({ subjectKey, batchKey }) => {
  const [sectionFilter, setSectionFilter] = useState('all');
  const [expandedUnit, setExpandedUnit]   = useState(null);

  const { data: unitData,     loading: uL } = useApi(() => api.getUnits(subjectKey),    [subjectKey]);
  const { data: sectionsData, loading: sL } = useApi(() => api.getSections(batchKey),   [batchKey]);
  const { data: allStudents,  loading: stL} = useApi(() => api.getAllBatchStudents(batchKey), [batchKey]);

  if (uL || sL || stL) return <div style={{ padding: 24 }}><Skel h={200} /></div>;

  const sectionStudents = sectionFilter === 'all'
    ? (sectionsData || []).reduce((s, x) => s + x.students, 0)
    : ((sectionsData || []).find(s => s.id === sectionFilter)?.students || 0);
  const sectionLabel = sectionFilter === 'all' ? 'All Sections' : sectionFilter;

  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: '18px 20px', borderBottom: `1px solid ${C.borderSoft}`,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h4 style={{ fontSize: 15, margin: 0, color: C.ink, fontWeight: 600 }}>Unit-by-unit completion</h4>
          <div style={{ fontSize: 12, color: C.slate, marginTop: 2 }}>{sectionLabel} · {sectionStudents} students</div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {['all', ...(sectionsData || []).map(s => s.id)].map(id => {
            const active = sectionFilter === id;
            return (
              <button key={id} onClick={() => setSectionFilter(id)} className="pill" style={{
                padding: '6px 12px', borderRadius: 6, fontFamily: 'inherit',
                border: `1px solid ${active ? C.ink : C.border}`,
                background: active ? C.ink : C.surface,
                color: active ? C.surface : C.ink, fontSize: 12, fontWeight: 500 }}>
                {id === 'all' ? 'All' : id}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '36px 1.6fr 110px 1fr 80px 200px 24px',
        padding: '10px 20px', background: C.bgSoft, borderBottom: `1px solid ${C.border}`, gap: 16 }}>
        {['#','Unit','Type','Students','% Rate','Progress',''].map((h,i) => (
          <div key={i} style={{ fontSize: 11, color: C.slate, fontWeight: 600 }}>{h}</div>
        ))}
      </div>

      {(unitData || []).map((u, idx) => {
        const sectionMod  = sectionFilter === 'all' ? 1 : (1 / (sectionsData?.length || 1));
        const adjRate     = Math.min(100, +(u.rate * (sectionFilter === 'all' ? 1 : 1)).toFixed(1));
        const completed   = Math.round(sectionStudents * adjRate / 100);
        const pending     = sectionStudents - completed;
        const isExpanded  = expandedUnit === idx;
        const visStudents = sectionFilter === 'all'
          ? (allStudents || [])
          : (allStudents || []).filter(s => s.sectionId === sectionFilter);

        return (
          <div key={idx}>
            <div className="rise" onClick={() => setExpandedUnit(isExpanded ? null : idx)}
              style={{ display: 'grid', gridTemplateColumns: '36px 1.6fr 110px 1fr 80px 200px 24px',
                alignItems: 'center', gap: 16, padding: '14px 20px',
                borderBottom: `1px solid ${C.borderSoft}`, cursor: 'pointer',
                animationDelay: `${idx * 40}ms`, background: isExpanded ? C.bgSoft : 'transparent',
                transition: 'background 160ms ease' }}>
              <div className="tab-num" style={{ fontSize: 12, color: C.mute, fontWeight: 500 }}>{String(idx+1).padStart(2,'0')}</div>
              <div style={{ fontSize: 14, color: C.ink, fontWeight: 500 }}>{u.unit}</div>
              <Badge kind={u.type==='QUIZ'?'warn':u.type==='EXAM'?'bad':u.type==='PRACTICE'?'accent':'neutral'}>{u.type}</Badge>
              <div className="tab-num" style={{ fontSize: 13, color: C.ink }}>
                <span style={{ color: C.success, fontWeight: 600 }}>{completed}</span>
                <span style={{ color: C.mute }}> of {sectionStudents}</span>
                <span style={{ color: C.danger, fontSize: 11, marginLeft: 8, fontWeight: 500 }}>· {pending} pending</span>
              </div>
              <div className="tab-num" style={{ fontSize: 18, fontWeight: 600, color: healthColor(scoreToHealth(adjRate)) }}>{adjRate}%</div>
              <ProgressLine value={adjRate} color={healthColor(scoreToHealth(adjRate))} height={6} delay={200 + idx * 40} />
              <ChevronRight size={14} color={C.mute} style={{ transition: 'transform 240ms cubic-bezier(0.16,1,0.3,1)',
                transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }} />
            </div>

            {isExpanded && (
              <div style={{ background: C.bgSoft, padding: '16px 20px',
                borderBottom: `1px solid ${C.borderSoft}`, animation: 'screenIn 280ms cubic-bezier(0.16,1,0.3,1)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{ fontSize: 12, color: C.slate, fontWeight: 600 }}>Student-level · {sectionLabel}</div>
                  <div style={{ display: 'flex', gap: 14, fontSize: 11, color: C.slate }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><span style={{ width: 8, height: 8, borderRadius: 999, background: C.success }} />Done</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><span style={{ width: 8, height: 8, borderRadius: 999, background: C.danger }} />Pending</span>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8 }}>
                  {visStudents.map((st, i) => {
                    const done = st.percent > (100 - adjRate);
                    return (
                      <div key={st.id} className="rise" style={{ display: 'flex', alignItems: 'center', gap: 10,
                        padding: '8px 10px', background: C.surface, borderRadius: 6,
                        border: `1px solid ${done ? C.successSoft : C.dangerSoft}`, animationDelay: `${i*30}ms` }}>
                        <div style={{ width: 22, height: 22, borderRadius: 999, flexShrink: 0,
                          background: done ? C.successSoft : C.dangerSoft,
                          color: done ? C.success : C.danger,
                          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 600 }}>
                          {st.name.split(' ').map(n=>n[0]).join('')}
                        </div>
                        <span style={{ fontSize: 12, color: C.ink, flex: 1 }}>{st.name}</span>
                        <div style={{ width: 7, height: 7, borderRadius: 999, background: done ? C.success : C.danger, flexShrink: 0 }} />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </Card>
  );
};

// ==================== QUIZ PANEL ====================
const QuizPanel = ({ currentSubject, batchKey, semKey }) => {
  const [scope, setScope]             = useState('course');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [subjectId, setSubjectId]     = useState(currentSubject.id);
  const [ddOpen, setDdOpen]           = useState(false);

  const { data: semSubjects }  = useApi(() => api.getSubjects(semKey),      [semKey]);
  const { data: quizData }     = useApi(() => api.getQuizzes(subjectId),    [subjectId]);
  const { data: sectionsData } = useApi(() => api.getSections(batchKey),    [batchKey]);
  const { data: allStudents }  = useApi(() => api.getAllBatchStudents(batchKey), [batchKey]);

  const activeSubject = (semSubjects || []).find(s => s.id === subjectId) || currentSubject;
  const adjustedQuizzes = useMemo(() => {
    if (!quizData || !sectionsData) return [];
    const sectionMod = sectionFilter === 'all' ? 1
      : (1 / (sectionsData.length || 1));
    return quizData.map(q => ({
      ...q,
      unlocked:  sectionFilter === 'all' ? q.unlocked  : Math.round(q.unlocked  * sectionMod),
      attempted: sectionFilter === 'all' ? q.attempted : Math.round(q.attempted * sectionMod),
      passed:    sectionFilter === 'all' ? q.passed    : Math.round(q.passed    * sectionMod),
    }));
  }, [quizData, sectionsData, sectionFilter]);

  const totalUnlocked  = adjustedQuizzes.reduce((a,q) => a+q.unlocked,  0);
  const totalAttempted = adjustedQuizzes.reduce((a,q) => a+q.attempted, 0);
  const totalPassed    = adjustedQuizzes.reduce((a,q) => a+q.passed,    0);
  const totalFailed    = totalAttempted - totalPassed;
  const notAttempted   = totalUnlocked  - totalAttempted;
  const avgScore       = adjustedQuizzes.length
    ? +(adjustedQuizzes.reduce((a,q) => a+q.avgScore,0) / adjustedQuizzes.length).toFixed(1)
    : 0;

  const scopes = [{ id:'course',label:'Overall'},{ id:'section',label:'Section-wise'},{ id:'student',label:'Student-wise'}];
  const visStudents = sectionFilter === 'all'
    ? (allStudents || [])
    : (allStudents || []).filter(s => s.sectionId === sectionFilter);

  return (
    <div>
      {/* Filter row */}
      <Card style={{ padding: 16, marginBottom: 14, display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {/* Subject dropdown */}
          <div style={{ position: 'relative' }}>
            <div style={{ fontSize: 11, color: C.mute, marginBottom: 4, fontWeight: 500 }}>Subject</div>
            <button onClick={() => setDdOpen(!ddOpen)} style={{ display: 'flex', alignItems: 'center', gap: 8,
              padding: '8px 12px', border: `1px solid ${C.border}`, background: C.surface, borderRadius: 8,
              fontFamily: 'inherit', fontSize: 13, color: C.ink, cursor: 'pointer', minWidth: 280,
              justifyContent: 'space-between', fontWeight: 500 }}>
              <span>{activeSubject.title}</span>
              <ChevronDown size={14} color={C.slate} style={{ transition: 'transform 200ms ease',
                transform: ddOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </button>
            {ddOpen && (
              <div className="dd-menu" style={{ position: 'absolute', top: '100%', left: 0, marginTop: 4,
                zIndex: 10, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8,
                boxShadow: '0 8px 24px -8px rgba(15,23,42,.16)', minWidth: 320, maxHeight: 360, overflowY: 'auto' }}>
                {(semSubjects || []).map(s => {
                  const isActive = s.id === subjectId;
                  return (
                    <button key={s.id} onClick={() => { setSubjectId(s.id); setDdOpen(false); }} style={{
                      width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      gap: 12, padding: '10px 14px', fontFamily: 'inherit',
                      background: isActive ? C.accentBg : 'transparent', border: 'none',
                      cursor: 'pointer', textAlign: 'left', borderBottom: `1px solid ${C.borderSoft}` }}>
                      <div>
                        <div style={{ fontSize: 13, color: C.ink, fontWeight: isActive ? 600 : 500 }}>{s.title}</div>
                        <div style={{ fontSize: 11, color: C.mute, marginTop: 2 }}>{s.code} · {s.category}</div>
                      </div>
                      {isActive && <CircleCheck size={14} color={C.accent} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section filter */}
          <div>
            <div style={{ fontSize: 11, color: C.mute, marginBottom: 4, fontWeight: 500 }}>Section</div>
            <div style={{ display: 'flex', gap: 4 }}>
              {['all', ...(sectionsData||[]).map(s=>s.id)].map(id => {
                const active = sectionFilter === id;
                return (
                  <button key={id} onClick={() => setSectionFilter(id)} className="pill" style={{
                    padding: '7px 12px', borderRadius: 6, fontFamily: 'inherit',
                    border: `1px solid ${active ? C.ink : C.border}`,
                    background: active ? C.ink : C.surface,
                    color: active ? C.surface : C.ink, fontSize: 12, fontWeight: 500 }}>
                    {id === 'all' ? 'All' : id}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Scope toggle */}
        <div>
          <div style={{ fontSize: 11, color: C.mute, marginBottom: 4, fontWeight: 500 }}>View</div>
          <div style={{ display: 'flex', gap: 4, padding: 3, background: C.bgSoft, borderRadius: 8 }}>
            {scopes.map(t => {
              const active = scope === t.id;
              return (
                <button key={t.id} onClick={() => setScope(t.id)} style={{ padding: '7px 14px', borderRadius: 6,
                  fontFamily: 'inherit', border: 'none', cursor: 'pointer',
                  background: active ? C.surface : 'transparent', color: active ? C.ink : C.slate,
                  fontSize: 13, fontWeight: active ? 600 : 500,
                  boxShadow: active ? '0 1px 3px rgba(15,23,42,.08)' : 'none',
                  transition: 'all 160ms ease' }}>
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Funnel + avg score */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12, marginBottom: 14 }}
        key={`${subjectId}-${sectionFilter}-${scope}`}>
        <Card style={{ padding: 24 }}>
          <div style={{ marginBottom: 18 }}>
            <h4 style={{ fontSize: 15, margin: 0, color: C.ink, fontWeight: 600 }}>Quiz attempt funnel</h4>
            <div style={{ fontSize: 12, color: C.slate, marginTop: 4 }}>
              {activeSubject.title} · {sectionFilter === 'all' ? 'All sections' : sectionFilter}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 20 }}>
            <Metric label="Quizzes Unlocked"  value={totalUnlocked} />
            <Metric label="Not Attempted"     value={notAttempted}  kind="bad"
              hint={`${totalUnlocked > 0 ? (notAttempted/totalUnlocked*100).toFixed(1) : 0}% drop-off`} />
            <Metric label="Quizzes Passed"    value={totalPassed}   kind="good" />
            <Metric label="Quizzes Failed"    value={totalFailed}   kind="warn" />
          </div>
        </Card>
        <Card style={{ padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <div style={{ fontSize: 12, color: C.slate, fontWeight: 600, marginBottom: 6 }}>Avg Best Attempt</div>
          <div className="tab-num" style={{ fontSize: 64, color: C.accent, lineHeight: 1, fontWeight: 600, letterSpacing: -1.5 }}>
            <AnimatedNum value={avgScore} decimals={1} duration={900} /><span style={{ fontSize: 26 }}>%</span>
          </div>
          <div style={{ fontSize: 12, color: C.slate, marginTop: 10 }}>
            across {totalAttempted.toLocaleString()} attempts
          </div>
          <div style={{ marginTop: 14, padding: '7px 14px', background: C.successSoft, borderRadius: 6,
            fontSize: 12, color: C.success, fontWeight: 500 }}>
            {totalUnlocked > 0 ? (totalPassed/totalUnlocked*100).toFixed(1) : 0}% of unlocked quizzes passed
          </div>
        </Card>
      </div>

      {/* Course-wise table */}
      {scope === 'course' && (
        <Card style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: `1px solid ${C.borderSoft}` }}>
            <h4 style={{ fontSize: 15, margin: 0, color: C.ink, fontWeight: 600 }}>
              {activeSubject.title} · {adjustedQuizzes.length} quizzes
            </h4>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '36px 2fr 1fr 100px 100px 100px 100px 30px',
            padding: '10px 20px', borderBottom: `1px solid ${C.border}`, background: C.bgSoft }}>
            {['#','Quiz','Type','Unlocked','Attempted','Passed','Avg Score',''].map((h,i) => (
              <div key={i} style={{ fontSize: 11, color: C.slate, fontWeight: 600 }}>{h}</div>
            ))}
          </div>
          {adjustedQuizzes.map((q, idx) => (
            <div key={q.id} className="rise row" style={{ display: 'grid',
              gridTemplateColumns: '36px 2fr 1fr 100px 100px 100px 100px 30px',
              padding: '12px 20px', borderBottom: idx < adjustedQuizzes.length-1 ? `1px solid ${C.borderSoft}` : 'none',
              alignItems: 'center', animationDelay: `${idx*40}ms`, cursor: 'pointer' }}>
              <div className="tab-num" style={{ fontSize: 12, color: C.mute, fontWeight: 500 }}>{String(idx+1).padStart(2,'0')}</div>
              <div style={{ fontSize: 14, color: C.ink, fontWeight: 500 }}>{q.title}</div>
              <div><Badge kind={q.type==='PRACTICE_QUIZ'?'accent':'warn'}>{q.type}</Badge></div>
              <div className="tab-num" style={{ fontSize: 13, color: C.ink, fontWeight: 500 }}>{q.unlocked}</div>
              <div className="tab-num" style={{ fontSize: 13, color: C.ink, fontWeight: 500 }}>{q.attempted}</div>
              <div className="tab-num" style={{ fontSize: 13, color: C.success, fontWeight: 600 }}>{q.passed}</div>
              <div className="tab-num" style={{ fontSize: 16, color: healthColor(scoreToHealth(q.avgScore)), fontWeight: 600 }}>{q.avgScore}%</div>
              <ChevronRight size={14} color={C.mute} />
            </div>
          ))}
        </Card>
      )}

      {/* Section-wise view */}
      {scope === 'section' && (
        <Card style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: `1px solid ${C.borderSoft}` }}>
            <h4 style={{ fontSize: 15, margin: 0, color: C.ink, fontWeight: 600 }}>
              {activeSubject.title} · {(sectionsData||[]).length} sections compared
            </h4>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${(sectionsData||[]).length}, 1fr)`, gap: 12, padding: 20 }}>
            {(sectionsData||[]).map((s, idx) => {
              const totalQ   = s.students * adjustedQuizzes.length;
              const attempted= Math.round(totalQ * 0.72);
              const passed   = Math.round(attempted * (s.quizPass / 100));
              const failed   = attempted - passed;
              return (
                <Card key={s.id} delay={idx*60} style={{ padding: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
                    <div>
                      <div style={{ fontSize: 11, color: C.mute, marginBottom: 2, fontWeight: 500 }}>SECTION</div>
                      <h4 style={{ fontSize: 22, color: C.ink, margin: 0, fontWeight: 600, letterSpacing: -0.3 }}>{s.name}</h4>
                    </div>
                    <Badge kind={scoreToHealth(s.quizPass)}>{healthLabel(scoreToHealth(s.quizPass))}</Badge>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[{l:'Available',v:totalQ},{l:'Attempted',v:attempted},
                      {l:'Passed',v:passed,c:C.success},{l:'Failed',v:failed,c:C.danger}].map((r,i)=>(
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                        <span style={{ color: C.slate }}>{r.l}</span>
                        <span className="tab-num" style={{ color: r.c||C.ink, fontWeight: 500 }}>{r.v}</span>
                      </div>
                    ))}
                    <div style={{ height: 1, background: C.borderSoft, margin: '4px 0' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <span style={{ color: C.slate }}>Pass rate</span>
                      <span className="tab-num" style={{ fontSize: 16, color: healthColor(scoreToHealth(s.quizPass)), fontWeight: 600 }}>{s.quizPass}%</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <span style={{ color: C.slate }}>Avg score</span>
                      <span className="tab-num" style={{ fontSize: 14, color: healthColor(scoreToHealth(s.avgScore)), fontWeight: 600 }}>{s.avgScore}%</span>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </Card>
      )}

      {/* Student-wise view */}
      {scope === 'student' && (
        <Card style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: `1px solid ${C.borderSoft}` }}>
            <h4 style={{ fontSize: 15, margin: 0, color: C.ink, fontWeight: 600 }}>{activeSubject.title} · individual learners</h4>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '36px 1.6fr 100px 1fr 90px 90px 100px 100px',
            padding: '10px 20px', borderBottom: `1px solid ${C.border}`, background: C.bgSoft }}>
            {['#','Student','Section','Attempted','Passed','Failed','Avg Score','Status'].map((h,i)=>(
              <div key={i} style={{ fontSize: 11, color: C.slate, fontWeight: 600 }}>{h}</div>
            ))}
          </div>
          {visStudents.map((st, idx) => {
            const attempted= Math.round(adjustedQuizzes.length * st.percent / 100);
            const passed   = Math.round(attempted * (st.quizScore / 100));
            const failed   = Math.max(0, attempted - passed);
            return (
              <div key={st.id} className="rise row" style={{
                display: 'grid', gridTemplateColumns: '36px 1.6fr 100px 1fr 90px 90px 100px 100px',
                padding: '12px 20px', borderBottom: idx < visStudents.length-1 ? `1px solid ${C.borderSoft}` : 'none',
                alignItems: 'center', animationDelay: `${idx*30}ms`, cursor: 'pointer' }}>
                <div className="tab-num" style={{ fontSize: 12, color: C.mute, fontWeight: 500 }}>{String(idx+1).padStart(2,'0')}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 26, height: 26, borderRadius: 999, background: C.accentBg, color: C.accent,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 600 }}>
                    {st.name.split(' ').map(n=>n[0]).join('')}
                  </div>
                  <span style={{ fontSize: 13, color: C.ink, fontWeight: 500 }}>{st.name}</span>
                </div>
                <div><Badge kind="neutral">{st.sectionId}</Badge></div>
                <div className="tab-num" style={{ fontSize: 13, color: C.ink, fontWeight: 500 }}>{attempted} of {adjustedQuizzes.length}</div>
                <div className="tab-num" style={{ fontSize: 13, color: C.success, fontWeight: 600 }}>{passed}</div>
                <div className="tab-num" style={{ fontSize: 13, color: C.danger,  fontWeight: 600 }}>{failed}</div>
                <div className="tab-num" style={{ fontSize: 15, color: healthColor(scoreToHealth(st.quizScore)), fontWeight: 600 }}>{st.quizScore}%</div>
                <div>
                  <Badge kind={st.status==='excellent'?'good':st.status==='on-track'?'accent':'bad'}>
                    {st.status==='excellent'?'Excellent':st.status==='on-track'?'On track':'At risk'}
                  </Badge>
                </div>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
};

// ==================== L5: SUBJECT DETAIL ====================
const SubjectDetailView = ({ subject, onSelectSection }) => {
  const [tab, setTab] = useState('schedule');

  const { data: weekData,    loading: wL } = useApi(() => api.getWeekDelivery(subject.id),     [subject.id]);
  const { data: sections,    loading: sL } = useApi(() => api.getSections(subject.batchKey),   [subject.batchKey]);
  const { data: assessments, loading: aL } = useApi(() => api.getBatchAssessments(subject.batchKey), [subject.batchKey]);

  const tabs = [
    { id: 'schedule',   label: 'Schedule Adherence',       icon: Calendar  },
    { id: 'completion', label: 'Lecture / Practice / Exam', icon: Target    },
    { id: 'quiz',       label: 'Quizzes',                   icon: FileText  },
    { id: 'assess',     label: 'Assessments',               icon: Award     },
    { id: 'sections',   label: 'Sections',                  icon: Layers    },
  ];

  return (
    <Pad>
      <div style={{ padding: '32px 0 20px' }}>
        <div style={{ fontSize: 12, color: C.accent, fontWeight: 600, marginBottom: 8 }}>Subject Deep Dive</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <h1 style={{ fontSize: 26, color: C.ink, margin: 0, fontWeight: 600, letterSpacing: -0.4 }}>{subject.title}</h1>
          <Badge kind="neutral">{subject.code}</Badge>
        </div>
        <div style={{ color: C.slate, fontSize: 13 }}>
          {subject.category} · {subject.delivered}/{subject.planned} sessions delivered
        </div>
      </div>

      <Card style={{ padding: 24, marginBottom: 20 }} delay={100}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 20 }}>
          <Metric label="Sessions Planned"   value={subject.planned}   />
          <Metric label="Sessions Delivered" value={subject.delivered} hint={`${subject.adherence}% adherence`} />
          <Metric label="Lecture Units"      value={subject.lecture}   hint="completed" />
          <Metric label="Practice Units"     value={subject.practice}  hint="completed" />
          <Metric label="Exam Units"         value={subject.exam}      hint="completed" />
          <Metric label="Quiz Pass Rate"     value={subject.quizPass}  decimals={1} suffix="%" kind={scoreToHealth(subject.quizPass)} />
        </div>
      </Card>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, borderBottom: `1px solid ${C.border}`, marginBottom: 20 }}>
        {tabs.map((t) => {
          const Icon = t.icon; const active = tab === t.id;
          return (
            <button key={t.id} onClick={() => setTab(t.id)} className="tab" style={{
              background: 'none', border: 'none', padding: '12px 18px',
              display: 'flex', alignItems: 'center', gap: 7,
              color: active ? C.ink : C.slate, fontSize: 13, fontWeight: active ? 600 : 500,
              borderBottom: active ? `2px solid ${C.ink}` : '2px solid transparent',
              marginBottom: -1, fontFamily: 'inherit' }}>
              <Icon size={14} />{t.label}
            </button>
          );
        })}
      </div>

      <div className="screen-in" key={tab}>
        {/* Schedule Adherence */}
        {tab === 'schedule' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 12 }}>
            <Card style={{ padding: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h4 style={{ fontSize: 15, margin: 0, color: C.ink, fontWeight: 600 }}>Week-wise delivery</h4>
                <Badge kind="accent">{(weekData||[]).length} weeks</Badge>
              </div>
              {wL ? <Skel h={240} /> : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={weekData || []} margin={{ top:8,right:8,left:-20,bottom:0 }}>
                    <CartesianGrid stroke={C.borderSoft} vertical={false} />
                    <XAxis dataKey="week" tick={{ fontSize:10, fill:C.slate }} axisLine={{ stroke:C.border }} tickLine={false} />
                    <YAxis tick={{ fontSize:10, fill:C.slate }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:6, fontSize:12, fontFamily:'inherit' }} />
                    <Bar dataKey="planned"   fill={C.borderSoft} radius={[3,3,0,0]} animationDuration={700} />
                    <Bar dataKey="delivered" fill={C.accent}     radius={[3,3,0,0]} animationDuration={700} animationBegin={120} />
                    <Bar dataKey="ontime"    fill={C.ink}        radius={[3,3,0,0]} animationDuration={700} animationBegin={240} />
                  </BarChart>
                </ResponsiveContainer>
              )}
              <div style={{ display:'flex', gap:16, marginTop:10, fontSize:11, color:C.slate }}>
                {[{c:C.borderSoft,l:'Planned'},{c:C.accent,l:'Delivered'},{c:C.ink,l:'On time'}].map(x=>(
                  <span key={x.l} style={{ display:'flex', alignItems:'center', gap:5 }}>
                    <span style={{ width:9, height:9, background:x.c, borderRadius:2 }} />{x.l}
                  </span>
                ))}
              </div>
            </Card>
            <Card style={{ padding: 22 }}>
              <h4 style={{ fontSize:15, margin:'0 0 16px', color:C.ink, fontWeight:600 }}>Adherence trend</h4>
              {wL ? <Skel h={240} /> : (
                <ResponsiveContainer width="100%" height={240}>
                  <AreaChart data={weekData || []} margin={{ top:8,right:8,left:-20,bottom:0 }}>
                    <defs>
                      <linearGradient id="adh" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={C.accent} stopOpacity={0.4} />
                        <stop offset="100%" stopColor={C.accent} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke={C.borderSoft} vertical={false} />
                    <XAxis dataKey="week" tick={{ fontSize:10, fill:C.slate }} axisLine={{ stroke:C.border }} tickLine={false} />
                    <YAxis tick={{ fontSize:10, fill:C.slate }} axisLine={false} tickLine={false} domain={[0,100]} />
                    <Tooltip contentStyle={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:6, fontSize:12, fontFamily:'inherit' }} />
                    <Area type="monotone" dataKey="score" stroke={C.accent} strokeWidth={2} fill="url(#adh)" animationDuration={900} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </Card>
          </div>
        )}

        {/* Completion */}
        {tab === 'completion' && (
          <UnitCompletionPanel subjectKey={subject.id} batchKey={subject.batchKey} />
        )}

        {/* Quizzes */}
        {tab === 'quiz' && (
          <QuizPanel currentSubject={subject} batchKey={subject.batchKey} semKey={subject.semKey} />
        )}

        {/* Assessments */}
        {tab === 'assess' && (
          <Card style={{ padding: 22 }}>
            <h4 style={{ fontSize:15, margin:'0 0 16px', color:C.ink, fontWeight:600 }}>Skill & Graded assessments</h4>
            <div style={{ display:'grid', gridTemplateColumns:'110px 1fr 110px 1fr 90px 100px',
              padding:'10px 0', borderBottom:`1px solid ${C.border}` }}>
              {['Date','Title','Type','Section','Attempted','Avg Score'].map((h,i)=>(
                <div key={i} style={{ fontSize:11, color:C.slate, fontWeight:600 }}>{h}</div>
              ))}
            </div>
            {aL ? <Skel h={120} s={{ marginTop: 12 }} /> : (assessments||[]).map((r,i)=>(
              <div key={i} className="rise" style={{ display:'grid',
                gridTemplateColumns:'110px 1fr 110px 1fr 90px 100px',
                padding:'12px 0', borderBottom:`1px solid ${C.borderSoft}`,
                alignItems:'center', fontSize:13, animationDelay:`${i*40}ms` }}>
                <div style={{ fontSize:12, color:C.slate, fontWeight:500 }}>{r.d}</div>
                <div style={{ color:C.ink, fontWeight:500 }}>{r.t}</div>
                <div><Badge kind="accent">{r.ty}</Badge></div>
                <div style={{ color:C.slate }}>{r.s}</div>
                <div className="tab-num" style={{ color:C.ink, fontWeight:500 }}>{r.n}</div>
                <div className="tab-num" style={{ fontSize:17, color:healthColor(scoreToHealth(r.sc)), fontWeight:600 }}>{r.sc}%</div>
              </div>
            ))}
          </Card>
        )}

        {/* Sections tab */}
        {tab === 'sections' && (
          <div>
            <SectionTitle sub="click a section to see student-level performance">Section roster</SectionTitle>
            {sL ? <Skel h={160} /> : (
              <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
                {(sections||[]).map((s, idx) => (
                  <Card key={s.id} hover onClick={() => onSelectSection(s)} delay={idx*60} style={{ padding:20 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:14 }}>
                      <div>
                        <div style={{ fontSize:11, color:C.mute, fontWeight:500, marginBottom:3 }}>SECTION</div>
                        <h4 style={{ fontSize:24, color:C.ink, margin:0, fontWeight:600, letterSpacing:-0.3 }}>{s.name}</h4>
                      </div>
                      <ArrowUpRight size={14} color={C.mute} />
                    </div>
                    <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                      {[{l:'Students',v:s.students,c:C.ink},{l:'Adherence',v:`${s.adherence}%`,c:healthColor(scoreToHealth(s.adherence))},
                        {l:'Completion',v:`${s.completion}%`,c:C.ink},{l:'Avg score',v:`${s.avgScore}%`,c:healthColor(scoreToHealth(s.avgScore))}].map((m,i)=>(
                        <div key={i} style={{ display:'flex', justifyContent:'space-between', fontSize:12 }}>
                          <span style={{ color:C.slate }}>{m.l}</span>
                          <span className="tab-num" style={{ color:m.c, fontWeight:i===3?600:500, fontSize:i===3?16:12 }}>{m.v}</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Pad>
  );
};

// ==================== L6: SECTION ====================
const SectionView = ({ section, onSelect }) => {
  const { data: studentsData, loading, error } = useApi(
    () => api.getSectionStudents(section.batchKey, section.id),
    [section.batchKey, section.id]);

  return (
    <Pad>
      <div style={{ padding: '32px 0 20px' }}>
        <div style={{ fontSize: 12, color: C.accent, fontWeight: 600, marginBottom: 8 }}>Section Roster</div>
        <h1 style={{ fontSize: 26, color: C.ink, margin: '0 0 6px', fontWeight: 600, letterSpacing: -0.3 }}>
          Section {section.name}
        </h1>
        <div style={{ color: C.slate, fontSize: 13 }}>
          {section.students} students · {section.completion}% avg completion
        </div>
      </div>

      <Card style={{ padding: 24, marginBottom: 20 }} delay={100}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 24 }}>
          <Metric label="Students"   value={section.students}   />
          <Metric label="Adherence"  value={section.adherence}  decimals={1} suffix="%" kind={scoreToHealth(section.adherence)} />
          <Metric label="Completion" value={section.completion} decimals={1} suffix="%" />
          <Metric label="Avg score"  value={section.avgScore}   decimals={1} suffix="%" kind={scoreToHealth(section.avgScore)} />
        </div>
      </Card>

      <SectionTitle sub="sorted by completion">Students</SectionTitle>

      {loading ? <div style={{ padding: 24 }}><Skel h={200} /></div>
        : error ? <ErrorState message={error} />
        : (
        <Card style={{ overflow: 'hidden' }} delay={200}>
          <div style={{ display:'grid', gridTemplateColumns:'36px 1.4fr 1fr 1fr 1fr 1fr 100px 30px',
            padding:'10px 20px', borderBottom:`1px solid ${C.border}`, background:C.bgSoft }}>
            {['#','Student','User ID','Units done','Completion','Quiz','Status',''].map((h,i)=>(
              <div key={i} style={{ fontSize:11, color:C.slate, fontWeight:600 }}>{h}</div>
            ))}
          </div>
          {(studentsData||[]).map((st, idx) => (
            <div key={st.id} onClick={() => onSelect(st)} className="row rise" style={{
              display:'grid', gridTemplateColumns:'36px 1.4fr 1fr 1fr 1fr 1fr 100px 30px',
              padding:'14px 20px', borderBottom:idx<studentsData.length-1?`1px solid ${C.borderSoft}`:'none',
              cursor:'pointer', alignItems:'center', animationDelay:`${250+idx*35}ms` }}>
              <div className="tab-num" style={{ fontSize:12, color:C.mute, fontWeight:500 }}>{String(idx+1).padStart(2,'0')}</div>
              <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                <div style={{ width:28, height:28, borderRadius:999, background:C.accentBg, color:C.accent,
                  display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:600 }}>
                  {st.name.split(' ').map(n=>n[0]).join('')}
                </div>
                <span style={{ fontSize:13, color:C.ink, fontWeight:500 }}>{st.name}</span>
              </div>
              <div style={{ fontSize:11, color:C.slate, fontWeight:500, fontFamily:'monospace' }}>{st.id}</div>
              <div className="tab-num" style={{ fontSize:13, color:C.ink, fontWeight:500 }}>
                {st.completed}<span style={{ color:C.mute }}>/{st.unlocked}</span>
              </div>
              <div>
                <div className="tab-num" style={{ fontSize:13, color:C.ink, fontWeight:600, marginBottom:4 }}>{st.percent}%</div>
                <ProgressLine value={st.percent} color={healthColor(scoreToHealth(st.percent))} height={3} delay={400+idx*35} />
              </div>
              <div className="tab-num" style={{ fontSize:13, color:healthColor(scoreToHealth(st.quizScore)), fontWeight:600 }}>{st.quizScore}%</div>
              <div>
                <Badge kind={st.status==='excellent'?'good':st.status==='on-track'?'accent':'bad'}>
                  {st.status==='excellent'?'Excellent':st.status==='on-track'?'On track':'At risk'}
                </Badge>
              </div>
              <ChevronRight size={14} color={C.mute} />
            </div>
          ))}
        </Card>
      )}
    </Pad>
  );
};

// ==================== L7: STUDENT ====================
const StudentView = ({ student }) => {
  const { data: timeline,       loading: tL } = useApi(() => api.getStudentTimeline(student.id),       [student.id]);
  const { data: courseProgress, loading: cL } = useApi(() => api.getStudentCourseProgress(student.id), [student.id]);
  const { data: assess,         loading: aL } = useApi(() => api.getStudentAssessments(student.id),    [student.id]);

  return (
    <Pad>
      <div style={{ padding: '32px 0 20px' }}>
        <div style={{ fontSize: 12, color: C.accent, fontWeight: 600, marginBottom: 8 }}>Learner Profile</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width:60, height:60, borderRadius:999, background:C.ink, color:C.surface,
            display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, fontWeight:600 }}>
            {student.name.split(' ').map(n=>n[0]).join('')}
          </div>
          <div>
            <h1 style={{ fontSize:26, color:C.ink, margin:'0 0 5px', fontWeight:600, letterSpacing:-0.3 }}>{student.name}</h1>
            <div style={{ display:'flex', gap:10, color:C.slate, fontSize:13, alignItems:'center' }}>
              <span style={{ fontFamily:'monospace', fontSize:12 }}>{student.id}</span>
              <span>·</span>
              <Badge kind={student.status==='excellent'?'good':student.status==='on-track'?'accent':'bad'}>
                {student.status==='excellent'?'Excellent':student.status==='on-track'?'On track':'At risk'}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <Card style={{ padding: 24, marginBottom: 20 }} delay={100}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 24 }}>
          <Metric label="Course Progress"   value={student.percent}    decimals={1} suffix="%" large kind={scoreToHealth(student.percent)} />
          <Metric label="Units Completed"   value={student.completed}  large hint={`of ${student.unlocked}`} />
          <Metric label="Quiz Score"        value={student.quizScore}  decimals={1} suffix="%" large kind={scoreToHealth(student.quizScore)} />
          <Metric label="Assessment Avg"    value={student.assessScore} decimals={1} suffix="%" large kind={scoreToHealth(student.assessScore)} />
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 12, marginBottom: 12 }}>
        {/* Timeline chart */}
        <Card style={{ padding: 22 }} delay={200}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
            <h4 style={{ fontSize:15, margin:0, color:C.ink, fontWeight:600 }}>Engagement timeline</h4>
            <Badge kind="neutral">Last {(timeline||[]).length} weeks</Badge>
          </div>
          {tL ? <Skel h={200} /> : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={timeline||[]} margin={{ top:8,right:8,left:-20,bottom:0 }}>
                <CartesianGrid stroke={C.borderSoft} vertical={false} />
                <XAxis dataKey="week" tick={{ fontSize:10, fill:C.slate }} axisLine={{ stroke:C.border }} tickLine={false} />
                <YAxis tick={{ fontSize:10, fill:C.slate }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:6, fontSize:12, fontFamily:'inherit' }} />
                <Line type="monotone" dataKey="units"   stroke={C.accent} strokeWidth={2.5} dot={{ r:3, fill:C.accent }} animationDuration={1000} />
                <Line type="monotone" dataKey="quizzes" stroke={C.ink}    strokeWidth={2.5} dot={{ r:3, fill:C.ink }}    animationDuration={1000} animationBegin={150} />
              </LineChart>
            </ResponsiveContainer>
          )}
          <div style={{ display:'flex', gap:16, marginTop:6, fontSize:11, color:C.slate }}>
            <span style={{ display:'flex', alignItems:'center', gap:5 }}><span style={{ width:12,height:2,background:C.accent }} />Units completed</span>
            <span style={{ display:'flex', alignItems:'center', gap:5 }}><span style={{ width:12,height:2,background:C.ink }} />Quizzes attempted</span>
          </div>
        </Card>

        {/* Course progress */}
        <Card style={{ padding: 22 }} delay={260}>
          <h4 style={{ fontSize:15, margin:'0 0 16px', color:C.ink, fontWeight:600 }}>Course progress</h4>
          {cL ? <Skel h={200} /> : (courseProgress||[]).map((c, i) => (
            <div key={i} className="rise" style={{ marginBottom:12, animationDelay:`${300+i*50}ms` }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5, fontSize:12 }}>
                <span style={{ color:C.ink, fontWeight:500 }}>{c.c}</span>
                <span className="tab-num" style={{ color:healthColor(scoreToHealth(c.p)), fontWeight:600 }}>{c.p}%</span>
              </div>
              <ProgressLine value={c.p} color={healthColor(scoreToHealth(c.p))} height={4} delay={400+i*50} />
            </div>
          ))}
        </Card>
      </div>

      {/* Recent assessments */}
      <Card style={{ padding: 22 }} delay={320}>
        <h4 style={{ fontSize:15, margin:'0 0 16px', color:C.ink, fontWeight:600 }}>Recent assessments</h4>
        <div style={{ display:'grid', gridTemplateColumns:'110px 1fr 110px 100px',
          padding:'10px 0', borderBottom:`1px solid ${C.border}` }}>
          {['Date','Title','Type','Score'].map((h,i)=>(
            <div key={i} style={{ fontSize:11, color:C.slate, fontWeight:600 }}>{h}</div>
          ))}
        </div>
        {aL ? <Skel h={100} s={{ marginTop: 12 }} /> : (assess||[]).map((a,i)=>(
          <div key={i} className="rise" style={{ display:'grid',
            gridTemplateColumns:'110px 1fr 110px 100px',
            padding:'12px 0', borderBottom:i<assess.length-1?`1px solid ${C.borderSoft}`:'none',
            alignItems:'center', fontSize:13, animationDelay:`${400+i*40}ms` }}>
            <div style={{ fontSize:12, color:C.slate, fontWeight:500 }}>{a.d}</div>
            <div style={{ color:C.ink, fontWeight:500 }}>{a.t}</div>
            <div><Badge kind={a.type==='SKILL'?'accent':'warn'}>{a.type}</Badge></div>
            <div className="tab-num" style={{ fontSize:17, color:healthColor(scoreToHealth(a.score)), fontWeight:600 }}>{a.score}%</div>
          </div>
        ))}
      </Card>
    </Pad>
  );
};

// ==================== APP ====================
export default function App() {
  const [path, setPath] = useState([]);
  const push = (type, item) => setPath([...path, { type, ...item }]);
  const jump = (idx)       => setPath(idx < 0 ? [] : path.slice(0, idx + 1));

  const depth = path.length;
  const last  = path[path.length - 1];

  return (
    <div className="ui" style={{ minHeight: '100vh', color: C.ink, background: C.bg }}>
      <style>{styles}</style>
      <TopBar path={path} onJump={jump} />

      <div className="screen-in" key={`${depth}-${last?.id||'root'}`} style={{ paddingBottom: 60 }}>
        {depth === 0 && (
          <UniversitiesView onSelect={(u) => push('university', u)} />
        )}
        {depth === 1 && last.type === 'university' && (
          <BatchesView university={last} onSelect={(b) => push('batch', b)} />
        )}
        {depth === 2 && last.type === 'batch' && (
          <SemestersView batch={last} onSelect={(s) => push('semester', s)} />
        )}
        {depth === 3 && last.type === 'semester' && (
          <SubjectsView
            semester={last}
            onSelect={(c) => {
              const batchItem = path.find(p => p.type === 'batch');
              push('subject', { ...c, batchKey: batchItem?.id, semKey: last.id });
            }}
          />
        )}
        {depth === 4 && last.type === 'subject' && (
          <SubjectDetailView
            subject={last}
            onSelectSection={(s) => push('section', { ...s, batchKey: last.batchKey })}
          />
        )}
        {depth === 5 && last.type === 'section' && (
          <SectionView section={last} onSelect={(s) => push('student', s)} />
        )}
        {depth === 6 && last.type === 'student' && (
          <StudentView student={last} />
        )}
      </div>

      <div style={{ borderTop:`1px solid ${C.border}`, padding:'16px 0', background:C.surface }}>
        <Pad>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', fontSize:12, color:C.mute }}>
            <span style={{ fontWeight:500 }}>NxtWave Analytics · Powered by BigQuery</span>
            <span>drill depth: {depth}/6</span>
          </div>
        </Pad>
      </div>
    </div>
  );
}
