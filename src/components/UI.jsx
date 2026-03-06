import React, { useState } from 'react'

const styles = {
  kpiGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: '12px 16px', borderBottom: '1px solid var(--border)' },
  kpiCard: { background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: 10 },
  kpiLabel: { fontSize: 10, color: 'var(--muted)', marginBottom: 4 },
  kpiSub: { fontSize: 10, color: 'var(--muted)', marginTop: 2 },
  personCard: { display: 'flex', gap: 10, padding: 8, background: 'var(--surface2)', borderRadius: 8, marginBottom: 6, border: '1px solid var(--border)' },
  personAvatar: { width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0, background: 'rgba(0,229,255,0.1)' },
  dataRow: { display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid rgba(26,58,82,0.4)', fontSize: 11 },
  tagList: { display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 },
}

const PARTY_COLORS = {
  UDA: { bg: 'rgba(0,229,255,0.12)', color: 'var(--accent)' },
  ODM: { bg: 'rgba(255,107,53,0.12)', color: 'var(--accent3)' },
  Jubilee: { bg: 'rgba(192,132,252,0.12)', color: 'var(--accent4)' },
  Wiper: { bg: 'rgba(57,255,20,0.12)', color: 'var(--accent2)' },
  'Ford-Kenya': { bg: 'rgba(255,215,0,0.12)', color: 'var(--gold)' },
  NARC: { bg: 'rgba(0,229,255,0.1)', color: 'var(--accent)' },
  CCM: { bg: 'rgba(192,132,252,0.1)', color: 'var(--accent4)' },
  default: { bg: 'rgba(255,215,0,0.1)', color: 'var(--gold)' },
}

export function KPIGrid({ items }) {
  return (
    <div style={styles.kpiGrid}>
      {items.map((item, i) => (
        <div key={i} style={styles.kpiCard}>
          <div style={styles.kpiLabel}>{item.label}</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: item.color || 'var(--accent)', fontFamily: "'Space Mono', monospace" }}>
            {item.value}
          </div>
          {item.sub && <div style={styles.kpiSub}>{item.sub}</div>}
        </div>
      ))}
    </div>
  )
}

export function PersonCard({ name, role, party, emoji = '👤' }) {
  if (!name) return null
  const pStyle = PARTY_COLORS[party] || PARTY_COLORS.default
  return (
    <div style={styles.personCard}>
      <div style={styles.personAvatar}>{emoji}</div>
      <div>
        <div style={{ fontSize: 12, fontWeight: 700 }}>{name}</div>
        <div style={{ fontSize: 10, color: 'var(--muted)' }}>{role}</div>
        {party && (
          <span style={{
            display: 'inline-block', padding: '1px 6px', borderRadius: 10,
            fontSize: 9, fontWeight: 700, marginTop: 2,
            background: pStyle.bg, color: pStyle.color
          }}>{party}</span>
        )}
      </div>
    </div>
  )
}

export function DataRow({ label, value, last }) {
  return (
    <div style={{ ...styles.dataRow, borderBottom: last ? 'none' : '1px solid rgba(26,58,82,0.4)' }}>
      <span style={{ color: 'var(--muted)' }}>{label}</span>
      <span style={{ color: 'var(--text)', fontWeight: 600, fontFamily: "'Space Mono',monospace", fontSize: 10 }}>{value}</span>
    </div>
  )
}

export function TagList({ items, variant = 'blue' }) {
  const colors = {
    green: { color: 'var(--accent2)', border: 'var(--accent2)', bg: 'rgba(57,255,20,0.06)' },
    blue: { color: 'var(--accent)', border: 'var(--accent)', bg: 'rgba(0,229,255,0.06)' },
    orange: { color: 'var(--accent3)', border: 'var(--accent3)', bg: 'rgba(255,107,53,0.06)' },
    purple: { color: 'var(--accent4)', border: 'var(--accent4)', bg: 'rgba(192,132,252,0.06)' },
  }
  const c = colors[variant] || colors.blue
  return (
    <div style={styles.tagList}>
      {(items || []).map((item, i) => (
        <span key={i} style={{
          padding: '2px 8px', borderRadius: 10, fontSize: 10,
          border: `1px solid ${c.border}`, color: c.color, background: c.bg
        }}>{item}</span>
      ))}
    </div>
  )
}

export function ProgressBar({ label, value, max, unit = '', color = 'var(--accent)' }) {
  const pct = Math.min(((value || 0) / max) * 100, 100)
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, marginBottom: 3 }}>
        <span style={{ color: 'var(--muted)' }}>{label}</span>
        <span style={{ color, fontFamily: "'Space Mono',monospace" }}>{value || 0}{unit}</span>
      </div>
      <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 2, transition: 'width 0.6s ease' }} />
      </div>
    </div>
  )
}

export function IssueBar({ issue, score, index }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, fontSize: 11 }}>
      <span style={{ width: 130, color: 'var(--muted)', flexShrink: 0 }}>{issue}</span>
      <div style={{ flex: 1, height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{
          height: '100%', borderRadius: 3, width: `${score}%`,
          background: 'linear-gradient(90deg, var(--accent), var(--accent4))'
        }} />
      </div>
      <span style={{ width: 32, textAlign: 'right', fontFamily: "'Space Mono',monospace", color: 'var(--accent)', fontSize: 10 }}>{score}%</span>
    </div>
  )
}

export function Collapsible({ icon, title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div style={{ borderBottom: '1px solid var(--border)', overflow: 'hidden' }}>
      <div
        onClick={() => setOpen(!open)}
        style={{
          padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8,
          cursor: 'pointer', background: open ? 'rgba(0,229,255,0.04)' : 'var(--surface2)',
          transition: 'background 0.2s'
        }}
      >
        <span style={{ fontSize: 14 }}>{icon}</span>
        <span style={{ fontSize: 12, fontWeight: 700, flex: 1 }}>{title}</span>
        <span style={{ color: 'var(--muted)', fontSize: 12 }}>{open ? '▲' : '▼'}</span>
      </div>
      {open && (
        <div className="fade-in" style={{ padding: '12px 16px' }}>
          {children}
        </div>
      )}
    </div>
  )
}

export function SectionHeader({ label, count }) {
  return (
    <div style={{
      padding: '8px 16px', fontSize: 11, fontWeight: 700, color: 'var(--muted)',
      background: 'var(--surface2)', borderBottom: '1px solid var(--border)',
      textTransform: 'uppercase', letterSpacing: '0.5px'
    }}>
      {label} {count !== undefined && `(${count})`}
    </div>
  )
}

export function Button({ children, onClick, variant = 'secondary', style = {} }) {
  const variants = {
    primary: { background: 'var(--accent)', color: 'var(--bg)', border: 'none' },
    secondary: { background: 'var(--surface2)', color: 'var(--text)', border: '1px solid var(--border)' },
    ghost: { background: 'transparent', color: 'var(--muted)', border: '1px solid var(--border)' },
  }
  return (
    <button onClick={onClick} style={{
      padding: '7px 14px', borderRadius: 6, fontSize: 11, fontWeight: 700,
      cursor: 'pointer', fontFamily: "'Sora', sans-serif",
      transition: 'opacity 0.2s', ...variants[variant], ...style
    }}
    onMouseEnter={e => e.target.style.opacity = '0.8'}
    onMouseLeave={e => e.target.style.opacity = '1'}
    >
      {children}
    </button>
  )
}

export function WeatherCard({ weather }) {
  if (!weather) return null
  return (
    <>
      <div style={{ textAlign: 'center', padding: '16px 0 8px' }}>
        <div style={{ fontSize: 42, fontWeight: 800, color: 'var(--accent)', fontFamily: "'Space Mono',monospace" }}>
          {weather.avg_temp_c}°C
        </div>
        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
          {weather.climate_zone} Climate Zone
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginTop: 8 }}>
        {[
          { val: `${weather.annual_rainfall_mm}mm`, label: 'Rainfall' },
          { val: weather.humidity, label: 'Humidity' },
          { val: weather.agro_ecological_zone || weather.drought_risk || '—', label: weather.agro_ecological_zone ? 'Agro Zone' : 'Drought Risk' },
        ].map((item, i) => (
          <div key={i} style={{ background: 'var(--surface2)', borderRadius: 8, padding: 8, textAlign: 'center' }}>
            <div style={{ fontSize: 12, fontWeight: 700 }}>{item.val}</div>
            <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>{item.label}</div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 8 }}>
        <DataRow label="Rainy Seasons" value={weather.rainy_seasons} />
      </div>
    </>
  )
}
