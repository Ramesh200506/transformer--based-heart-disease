import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './index.css';

const BACKEND = 'http://localhost:8000';

// ── Backend Status Dot ──
function BackendStatus({ online }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:'.4rem', fontSize:'.78rem',
      padding:'.3rem .8rem', borderRadius:'999px',
      background: online ? 'rgba(16,185,129,.12)' : 'rgba(239,68,68,.12)',
      border: `1px solid ${online ? 'rgba(16,185,129,.3)' : 'rgba(239,68,68,.3)'}`,
      color: online ? '#6ee7b7' : '#fca5a5', marginTop:'.5rem' }}>
      <span style={{ width:7, height:7, borderRadius:'50%', display:'inline-block',
        background: online ? '#10b981' : '#ef4444',
        boxShadow: online ? '0 0 6px #10b981' : '0 0 6px #ef4444',
        animation: online ? 'heartbeat 2s infinite' : 'none' }} />
      {online ? 'Backend Online' : 'Backend Offline — Demo Mode'}
    </div>
  );
}

// ── Demo prediction (no backend needed) ──
function demoPredict(form) {
  let score = 0;
  if (form.age > 55) score += 0.2;
  if (form.age > 65) score += 0.1;
  if (form.ap_hi > 140) score += 0.2;
  if (form.ap_hi > 160) score += 0.1;
  if (form.cholesterol > 1) score += 0.15;
  if (form.cholesterol === 3) score += 0.1;
  if (form.smoke === 1) score += 0.1;
  if (form.alco === 1) score += 0.05;
  if (form.active === 0) score += 0.1;
  if (form.gluc > 1) score += 0.05;
  const bmi = form.weight / ((form.height / 100) ** 2);
  if (bmi > 30) score += 0.1;
  const probability = Math.min(0.97, Math.max(0.03, score + (Math.random() * 0.05 - 0.025)));
  const prediction = probability > 0.5 ? 1 : 0;
  return { prediction, probability, message: prediction === 1 ? 'Heart Disease Detected' : 'No Heart Disease', demo: true };
}

// ── Particle Background ──
function Particles() {
  const count = 18;
  return (
    <div className="particles">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="particle"
          style={{
            left: `${Math.random() * 100}%`,
            animationDuration: `${8 + Math.random() * 14}s`,
            animationDelay: `${Math.random() * 10}s`,
            width: `${2 + Math.random() * 3}px`,
            height: `${2 + Math.random() * 3}px`,
            opacity: 0.3 + Math.random() * 0.5,
          }}
        />
      ))}
    </div>
  );
}

// ── Toggle Buttons ──
function ToggleField({ label, icon, name, value, onChange, options }) {
  return (
    <div className="field">
      <label><span className="icon">{icon}</span>{label}</label>
      <div className="toggle-group">
        {options.map(opt => (
          <button
            key={opt.value}
            type="button"
            className={`toggle-btn ${String(value) === String(opt.value) ? 'selected' : ''}`}
            onClick={() => onChange(name, opt.value)}
          >
            {opt.icon && <span>{opt.icon}</span>}
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Slider Field ──
function SliderField({ label, icon, name, value, onChange, min, max, step = 1, unit = '' }) {
  const pct = ((value - min) / (max - min)) * 100;
  const gradient = `linear-gradient(90deg, #6366f1 0%, #ec4899 ${pct}%, rgba(255,255,255,0.1) ${pct}%)`;
  return (
    <div className="field">
      <label><span className="icon">{icon}</span>{label}</label>
      <div className="slider-value-row">
        <span style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>{min}{unit}</span>
        <span className="slider-val">{value}{unit}</span>
        <span style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>{max}{unit}</span>
      </div>
      <input
        type="range"
        name={name}
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ background: gradient }}
        onChange={e => onChange(name, Number(e.target.value))}
      />
    </div>
  );
}

// ── Gauge SVG ──
function Gauge({ pct, isDanger }) {
  const R = 80;
  const FULL = Math.PI * R; // half circle
  const offset = FULL - (pct / 100) * FULL;
  const color = isDanger
    ? `url(#dangerGrad)`
    : `url(#safeGrad)`;

  return (
    <div className="gauge-wrap">
      <svg viewBox="0 0 200 110" className="gauge-svg">
        <defs>
          <linearGradient id="dangerGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
          <linearGradient id="safeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>
        <path
          className="gauge-track"
          d="M 20 100 A 80 80 0 0 1 180 100"
        />
        <path
          className="gauge-fill"
          d="M 20 100 A 80 80 0 0 1 180 100"
          stroke={color}
          strokeDasharray={FULL}
          strokeDashoffset={offset}
        />
        <text x="100" y="90" textAnchor="middle" className="gauge-center-text"
          fill={isDanger ? '#fca5a5' : '#6ee7b7'}>
          {Math.round(pct)}%
        </text>
        <text x="100" y="108" textAnchor="middle" className="gauge-label">
          {isDanger ? 'RISK SCORE' : 'SAFETY SCORE'}
        </text>
      </svg>
    </div>
  );
}

// ── Risk Bars ──
function RiskBars({ data, prediction }) {
  const bars = [
    { label: 'Age Risk',      val: Math.min(100, ((data.age - 30) / 50) * 100), color: '#6366f1' },
    { label: 'BP Risk',       val: Math.min(100, ((data.ap_hi - 100) / 80) * 100), color: '#ec4899' },
    { label: 'Weight Risk',   val: Math.min(100, ((data.weight - 50) / 80) * 100), color: '#f59e0b' },
    { label: 'Overall',       val: prediction * 100, color: prediction > .5 ? '#ef4444' : '#10b981' },
  ];
  return (
    <div className="risk-bars">
      {bars.map(b => (
        <div key={b.label}>
          <label>{b.label}<span style={{ color: '#fff', fontWeight: 600 }}>{Math.round(Math.max(0, b.val))}%</span></label>
          <div className="risk-bar-bg">
            <div className="risk-bar-fill" style={{ width: `${Math.max(0, b.val)}%`, background: b.color }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Steps Config ──
const STEPS = [
  { id: 1, title: 'Personal Info', desc: 'Basic demographic information', icon: '👤' },
  { id: 2, title: 'Vitals',        desc: 'Blood pressure & body metrics',  icon: '💓' },
  { id: 3, title: 'Lab Results',   desc: 'Cholesterol & glucose levels',   icon: '🔬' },
  { id: 4, title: 'Lifestyle',     desc: 'Daily habits & physical activity', icon: '🏃' },
];

const INITIAL = {
  age: 45, gender: 1,
  height: 170, weight: 70,
  ap_hi: 120, ap_lo: 80,
  cholesterol: 1, gluc: 1,
  smoke: 0, alco: 0, active: 1,
};

export default function App() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(INITIAL);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [backendOnline, setBackendOnline] = useState(null);

  // Ping backend on mount
  useEffect(() => {
    axios.get(`${BACKEND}/`, { timeout: 3000 })
      .then(() => setBackendOnline(true))
      .catch(() => setBackendOnline(false));
  }, []);

  const setField = (name, val) => {
    setForm(f => ({ ...f, [name]: val }));
    if (error) setError(null);
  };

  const handleInput = e => setField(e.target.name, Number(e.target.value) || e.target.value);

  const next = () => setStep(s => Math.min(s + 1, 4));
  const prev = () => setStep(s => Math.max(s - 1, 1));
  const reset = () => { setResult(null); setError(null); setStep(1); setForm(INITIAL); };

  const predict = async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = {
        age: parseFloat(form.age),
        gender: parseInt(form.gender),
        height: parseFloat(form.height),
        weight: parseFloat(form.weight),
        ap_hi: parseFloat(form.ap_hi),
        ap_lo: parseFloat(form.ap_lo),
        cholesterol: parseInt(form.cholesterol),
        gluc: parseInt(form.gluc),
        smoke: parseInt(form.smoke),
        alco: parseInt(form.alco),
        active: parseInt(form.active),
      };
      try {
        const res = await axios.post(`${BACKEND}/predict`, payload, { timeout: 5000 });
        setBackendOnline(true);
        setResult(res.data);
      } catch {
        // Backend unavailable — use demo mode
        setBackendOnline(false);
        await new Promise(r => setTimeout(r, 1200)); // simulate latency
        setResult(demoPredict(form));
      }
    } catch (err) {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Step Content ──
  const renderStep = () => {
    if (step === 1) return (
      <div className="step-content">
        <div className="step-header"><h2>👤 Personal Info</h2><p>Tell us about the patient's basic demographics</p></div>
        <div className="fields-grid">
          <SliderField label="Age" icon="🎂" name="age" value={form.age} onChange={setField} min={10} max={100} unit=" yrs" />
          <ToggleField label="Gender" icon="⚧" name="gender" value={form.gender} onChange={setField}
            options={[{ value: 1, label: 'Female', icon: '♀️' }, { value: 2, label: 'Male', icon: '♂️' }]} />
        </div>
      </div>
    );
    if (step === 2) return (
      <div className="step-content">
        <div className="step-header"><h2>💓 Body Vitals</h2><p>Enter blood pressure and physical measurements</p></div>
        <div className="fields-grid">
          <SliderField label="Height" icon="📏" name="height" value={form.height} onChange={setField} min={100} max={220} unit=" cm" />
          <SliderField label="Weight" icon="⚖️" name="weight" value={form.weight} onChange={setField} min={30} max={200} unit=" kg" />
          <SliderField label="Systolic BP" icon="🩺" name="ap_hi" value={form.ap_hi} onChange={setField} min={70} max={200} unit=" mmHg" />
          <SliderField label="Diastolic BP" icon="🩺" name="ap_lo" value={form.ap_lo} onChange={setField} min={50} max={140} unit=" mmHg" />
        </div>
      </div>
    );
    if (step === 3) return (
      <div className="step-content">
        <div className="step-header"><h2>🔬 Lab Results</h2><p>Provide cholesterol and glucose readings</p></div>
        <div className="fields-grid">
          <ToggleField label="Cholesterol Level" icon="🧪" name="cholesterol" value={form.cholesterol} onChange={setField}
            options={[{ value: 1, label: 'Normal' }, { value: 2, label: 'High' }, { value: 3, label: 'Very High' }]} />
          <ToggleField label="Glucose Level" icon="🍬" name="gluc" value={form.gluc} onChange={setField}
            options={[{ value: 1, label: 'Normal' }, { value: 2, label: 'High' }, { value: 3, label: 'Very High' }]} />
        </div>
      </div>
    );
    if (step === 4) return (
      <div className="step-content">
        <div className="step-header"><h2>🏃 Lifestyle</h2><p>Daily habits affect cardiovascular health significantly</p></div>
        <div className="fields-grid">
          <ToggleField label="Smoking" icon="🚬" name="smoke" value={form.smoke} onChange={setField}
            options={[{ value: 0, label: 'Non-Smoker', icon: '✅' }, { value: 1, label: 'Smoker', icon: '⚠️' }]} />
          <ToggleField label="Alcohol" icon="🍺" name="alco" value={form.alco} onChange={setField}
            options={[{ value: 0, label: 'No', icon: '✅' }, { value: 1, label: 'Yes', icon: '⚠️' }]} />
          <ToggleField label="Physical Activity" icon="🏋️" name="active" value={form.active} onChange={setField}
            options={[{ value: 0, label: 'Inactive', icon: '😴' }, { value: 1, label: 'Active', icon: '💪' }]} />
        </div>
        {/* Summary chips */}
        <div className="summary-grid" style={{ marginTop: '1.5rem' }}>
          {[
            { label: 'Age',     val: `${form.age} yrs` },
            { label: 'Gender',  val: form.gender === 2 ? 'Male' : 'Female' },
            { label: 'Height',  val: `${form.height} cm` },
            { label: 'Weight',  val: `${form.weight} kg` },
            { label: 'Sys BP',  val: `${form.ap_hi} mmHg` },
            { label: 'Dia BP',  val: `${form.ap_lo} mmHg` },
          ].map(c => (
            <div className="summary-chip" key={c.label}>
              <span className="chip-label">{c.label}</span>
              <span className="chip-val">{c.val}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // ── Result Screen ──
  if (result) {
    const isDanger = result.prediction === 1;
    const pct = isDanger
      ? (result.probability * 100)
      : ((1 - result.probability) * 100);
    return (
      <div className="page">
        <div className="bg-scene">
          <div className="orb orb-1" /><div className="orb orb-2" /><div className="orb orb-3" />
        </div>
        <Particles />
        <div className="site-header">
          <div className="logo-ring">❤️</div>
          <h1>AI Cardio Protect</h1>
          <p>Advanced Transformer Heart Disease Predictor</p>
        </div>
        <div className="card result-wrap" style={{ textAlign: 'center' }}>
          {result.demo && (
            <div style={{ fontSize:'.75rem', padding:'.4rem .9rem', background:'rgba(245,158,11,.1)',
              border:'1px solid rgba(245,158,11,.3)', borderRadius:'999px', color:'#fcd34d',
              display:'inline-block', marginBottom:'.8rem' }}>
              🧪 Demo Mode — Connect backend for real AI predictions
            </div>
          )}
          <span className={`result-badge ${isDanger ? 'badge-danger' : 'badge-success'}`}>
            {isDanger ? '⚠️ High Risk Detected' : '✅ Low Risk — Normal'}
          </span>
          <Gauge pct={pct} isDanger={isDanger} />
          <p className="result-desc">
            {isDanger
              ? 'Our AI model detected elevated cardiovascular risk based on your inputs. Please consult a qualified healthcare professional for a proper diagnosis.'
              : 'Great news! The AI model indicates a low probability of cardiovascular disease. Keep up your healthy lifestyle!'}
          </p>
          <RiskBars data={form} prediction={result.probability} />
          <button className="btn-retry" onClick={reset}>🔄 Check Another Patient</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="bg-scene">
        <div className="orb orb-1" /><div className="orb orb-2" /><div className="orb orb-3" />
      </div>
      <Particles />

      <header className="site-header">
        <div className="logo-ring">❤️</div>
        <h1>AI Cardio Protect</h1>
        <p>Advanced Transformer Heart Disease Predictor</p>
        {backendOnline !== null && <BackendStatus online={backendOnline} />}
      </header>

      {/* Step progress */}
      <div className="step-progress">
        {STEPS.map((s, i) => (
          <React.Fragment key={s.id}>
            <div className={`step-item ${step === s.id ? 'active' : step > s.id ? 'done' : ''}`}
              onClick={() => step > s.id && setStep(s.id)}>
              <div className="step-circle">
                {step > s.id ? '✓' : s.icon}
              </div>
              <span className="step-label">{s.title}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`step-connector ${step > s.id ? 'done' : ''}`} />
            )}
          </React.Fragment>
        ))}
      </div>

      <div className="card">
        {renderStep()}

        {error && (
          <div className="error-box">
            ⚠️ <span>{error}</span>
          </div>
        )}

        <div className="nav-row">
          {step > 1
            ? <button className="btn btn-ghost" onClick={prev}>← Back</button>
            : <div />
          }
          {step < 4
            ? <button className="btn btn-primary" onClick={next}>Next Step →</button>
            : <button className="btn btn-primary" onClick={predict} disabled={loading}>
                {loading ? <><span className="spin">⏳</span> Analyzing...</> : <>🔍 Predict Risk</>}
              </button>
          }
        </div>
      </div>
    </div>
  );
}
