import React, { useState } from 'react'
import { KPIGrid, PersonCard, DataRow, TagList, Collapsible, WeatherCard } from './UI.jsx'
import GroupsPanel from './GroupsPanel.jsx'

function fmt(n) {
  if (!n) return '0'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(0) + 'K'
  return n?.toString() || '0'
}

// ─── Language Tags ────────────────────────────────────────────────────────────
function LangTags({ langs }) {
  if (!langs?.length) return null
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
      {langs.map(l => (
        <span key={l} style={{
          padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700,
          background: 'rgba(0,229,255,.1)', border: '1px solid rgba(0,229,255,.25)', color: '#00e5ff'
        }}>{l}</span>
      ))}
    </div>
  )
}

// ─── Market Card ──────────────────────────────────────────────────────────────
function MarketCard({ market }) {
  if (!market) return null
  return (
    <div style={{
      background: 'var(--surface2)', border: '1px solid var(--border2)', borderRadius: 8,
      padding: '10px 12px', marginTop: 8
    }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--gold)' }}>🛒 {market.name}</div>
      <div style={{ fontSize: 10, color: 'var(--text2)', marginTop: 3 }}>
        📅 {market.day} · 🕕 {market.operating_hours || '6AM–6PM'}
        {market.stalls && <> · {market.stalls} stalls</>}
        {market.estimated_daily_traders && <> · ~{market.estimated_daily_traders} traders/day</>}
      </div>
      <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 3 }}>
        {(market.commodities || []).map(c => (
          <span key={c} style={{
            padding: '1px 7px', borderRadius: 10, fontSize: 10,
            background: 'rgba(255,215,0,.1)', border: '1px solid rgba(255,215,0,.3)', color: 'var(--gold)'
          }}>{c}</span>
        ))}
      </div>
    </div>
  )
}

// ─── Leader Card ──────────────────────────────────────────────────────────────
function LeaderCard({ title, leader, accentColor = 'var(--accent)' }) {
  if (!leader?.name) return null
  return (
    <div style={{
      background: 'var(--surface3)', border: `1px solid ${accentColor}33`,
      borderRadius: 8, padding: '10px 12px', marginBottom: 8
    }}>
      <div style={{ fontSize: 10, color: 'var(--text2)', fontWeight: 700, marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        {title}
      </div>
      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>{leader.name}</div>
      {leader.phone && (
        <div style={{ fontSize: 11, color: accentColor, fontFamily: "'Space Mono',monospace", marginTop: 3 }}>
          📞 {leader.phone}
        </div>
      )}
      {leader.office && (
        <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>🏛 {leader.office}</div>
      )}
      {leader.appointed && (
        <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 1 }}>Appointed: {leader.appointed}</div>
      )}
    </div>
  )
}

// ─── Level Badge ──────────────────────────────────────────────────────────────
function LevelBadge({ label, color = 'var(--accent)' }) {
  return (
    <span style={{
      display: 'inline-block', padding: '2px 9px', borderRadius: 10,
      fontSize: 10, fontWeight: 700, marginBottom: 8,
      background: color + '18', border: `1px solid ${color}44`, color
    }}>{label}</span>
  )
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────
function SubTabs({ tabs, active, onChange }) {
  return (
    <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', background: 'var(--surface)', flexShrink: 0 }}>
      {tabs.map(t => (
        <div
          key={t.key}
          onClick={() => onChange(t.key)}
          style={{
            flex: 1, padding: '8px 4px', textAlign: 'center', cursor: 'pointer',
            fontSize: 11, fontWeight: active === t.key ? 700 : 400,
            color: active === t.key ? 'var(--accent)' : 'var(--muted)',
            borderBottom: active === t.key ? '2px solid var(--accent)' : '2px solid transparent',
            transition: 'all .15s'
          }}>
          {t.label}
        </div>
      ))}
    </div>
  )
}

// ─── MjiKumiDetail ────────────────────────────────────────────────────────────
export function MjiKumiDetail({ mji, subLoc, loc, ward, sc, county, onBack }) {
  const [tab, setTab] = useState('info')
  const ctx = {
    level: 'mji_kumi', code: mji.code, name: mji.name,
    county: county?.code, sub_county: sc?.code, ward: ward?.code,
    location: loc?.code, sub_location: subLoc?.code
  }

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <button onClick={onBack} style={{
          background: 'transparent', border: '1px solid var(--border)', borderRadius: 6,
          color: 'var(--accent)', cursor: 'pointer', padding: '4px 10px', fontSize: 11,
          fontFamily: "'Sora',sans-serif", marginBottom: 8
        }}>← Back</button>
        <LevelBadge label="🏘 Mji Kumi / Village" color="var(--accent4)" />
        <div style={{ fontSize: 16, fontWeight: 800 }}>{mji.name}</div>
        <div style={{ fontSize: 10, color: 'var(--muted)', fontFamily: "'Space Mono',monospace" }}>{mji.code}</div>
      </div>
      <SubTabs tabs={[{key:'info',label:'ℹ Info'},{key:'groups',label:'🤝 Groups'}]} active={tab} onChange={setTab} />
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {tab === 'info' && (
          <div style={{ padding: '12px 16px' }}>
            <KPIGrid items={[
              { label: 'Population', value: fmt(mji.population), color: 'var(--accent4)' },
              { label: 'Households', value: fmt(mji.households), color: 'var(--accent)' },
            ]} />
            <div style={{ padding: '10px 16px' }}>
              <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 4, fontWeight: 600 }}>🗣 Language Groups</div>
              <LangTags langs={mji.languages || mji.dominant_language_groups} />
            </div>
            <LeaderCard title="Village Elder" leader={mji.elder || mji.village_elder} accentColor="var(--accent4)" />
            <MarketCard market={mji.market} />
            {(mji.issues || mji.key_issues)?.length > 0 && (
              <div style={{ marginTop: 10 }}>
                <div style={{ fontSize: 11, color: 'var(--text2)', fontWeight: 600, marginBottom: 4 }}>Key Issues</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {(mji.issues || mji.key_issues).map(i => (
                    <span key={i} style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, background: 'rgba(255,107,53,.12)', color: 'var(--accent3)', border: '1px solid rgba(255,107,53,.25)' }}>{i}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        {tab === 'groups' && <GroupsPanel locationContext={ctx} />}
      </div>
    </div>
  )
}

// ─── SubLocationDetail ────────────────────────────────────────────────────────
export function SubLocationDetail({ subLoc, loc, ward, sc, county, onBack, onMji }) {
  const [tab, setTab] = useState('info')
  const ctx = {
    level: 'sub_location', code: subLoc.code, name: subLoc.name,
    county: county?.code, sub_county: sc?.code, ward: ward?.code, location: loc?.code
  }
  const mjiList = subLoc.mji_kumi || []

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <button onClick={onBack} style={{
          background: 'transparent', border: '1px solid var(--border)', borderRadius: 6,
          color: 'var(--accent)', cursor: 'pointer', padding: '4px 10px', fontSize: 11,
          fontFamily: "'Sora',sans-serif", marginBottom: 8
        }}>← Back</button>
        <LevelBadge label="📍 Sub-Location" color="var(--accent2)" />
        <div style={{ fontSize: 16, fontWeight: 800 }}>{subLoc.name}</div>
        <div style={{ fontSize: 10, color: 'var(--muted)', fontFamily: "'Space Mono',monospace" }}>{subLoc.code}</div>
      </div>
      <SubTabs tabs={[{key:'info',label:'ℹ Info'},{key:'mji',label:`🏘 Mji (${mjiList.length})`},{key:'groups',label:'🤝 Groups'}]} active={tab} onChange={setTab} />
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {tab === 'info' && (
          <div style={{ padding: '12px 16px' }}>
            <KPIGrid items={[
              { label: 'Population', value: fmt(subLoc.population), color: 'var(--accent2)' },
              { label: 'Households', value: fmt(subLoc.households), color: 'var(--accent)' },
              { label: 'Mji Kumi', value: mjiList.length, color: 'var(--accent4)' },
            ]} />
            <div style={{ padding: '10px 16px' }}>
              <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 4, fontWeight: 600 }}>🗣 Language Groups</div>
              <LangTags langs={subLoc.languages || subLoc.dominant_language_groups} />
            </div>
            <LeaderCard title="Assistant Chief" leader={subLoc.asst_chief || subLoc.assistant_chief} accentColor="var(--accent2)" />
            <MarketCard market={subLoc.market} />
          </div>
        )}
        {tab === 'mji' && (
          <div style={{ padding: '10px 16px' }}>
            {mjiList.map((mj, i) => (
              <div key={mj.code} onClick={() => onMji(mj)}
                style={{
                  padding: '9px 12px', borderRadius: 8, cursor: 'pointer', marginBottom: 4,
                  border: '1px solid rgba(192,132,252,.2)', background: 'rgba(192,132,252,.04)',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  transition: 'all .15s'
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(192,132,252,.5)'; e.currentTarget.style.background = 'rgba(192,132,252,.08)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(192,132,252,.2)'; e.currentTarget.style.background = 'rgba(192,132,252,.04)' }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent4)' }}>{mj.name}</div>
                  <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>
                    Pop: {fmt(mj.population)} · {(mj.languages || mj.dominant_language_groups || [])[0]}
                  </div>
                </div>
                <span style={{ color: 'var(--muted)' }}>›</span>
              </div>
            ))}
          </div>
        )}
        {tab === 'groups' && <GroupsPanel locationContext={ctx} />}
      </div>
    </div>
  )
}

// ─── LocationDetail ───────────────────────────────────────────────────────────
export function LocationDetail({ loc, ward, sc, county, onBack, onSubLoc }) {
  const [tab, setTab] = useState('info')
  const ctx = {
    level: 'location', code: loc.code, name: loc.name,
    county: county?.code, sub_county: sc?.code, ward: ward?.code
  }
  const subLocs = loc.sub_locations || []

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <button onClick={onBack} style={{
          background: 'transparent', border: '1px solid var(--border)', borderRadius: 6,
          color: 'var(--accent)', cursor: 'pointer', padding: '4px 10px', fontSize: 11,
          fontFamily: "'Sora',sans-serif", marginBottom: 8
        }}>← Back</button>
        <LevelBadge label="📌 Location" color="var(--accent)" />
        <div style={{ fontSize: 16, fontWeight: 800 }}>{loc.name}</div>
        <div style={{ fontSize: 10, color: 'var(--muted)', fontFamily: "'Space Mono',monospace" }}>{loc.code}</div>
      </div>
      <SubTabs tabs={[{key:'info',label:'ℹ Info'},{key:'sublocs',label:`📍 Sub-Locs (${subLocs.length})`},{key:'groups',label:'🤝 Groups'}]} active={tab} onChange={setTab} />
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {tab === 'info' && (
          <div style={{ padding: '12px 16px' }}>
            <KPIGrid items={[
              { label: 'Population', value: fmt(loc.population), color: 'var(--accent)' },
              { label: 'Households', value: fmt(loc.households), color: 'var(--accent2)' },
              { label: 'Sub-Locations', value: subLocs.length, color: 'var(--accent3)' },
              { label: 'Mji Kumi', value: subLocs.reduce((s,sl) => s + (sl.mji_kumi?.length || 0), 0), color: 'var(--accent4)' },
            ]} />
            <div style={{ padding: '10px 16px' }}>
              <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 4, fontWeight: 600 }}>🗣 Language Groups</div>
              <LangTags langs={loc.languages || loc.dominant_language_groups} />
            </div>
            <LeaderCard title="Chief" leader={loc.chief} accentColor="var(--accent)" />
            <MarketCard market={loc.market} />
            {loc.weather && (
              <Collapsible icon="🌤" title="Weather">
                <WeatherCard weather={loc.weather} />
              </Collapsible>
            )}
            {loc.economic_activities?.primary && (
              <Collapsible icon="💰" title="Economy">
                <TagList items={loc.economic_activities.primary} variant="green" />
                <DataRow label="GDP Contrib" value={`KES ${fmt(loc.economic_activities.gdp_contribution_kes_m)}M`} />
                <DataRow label="Employment" value={loc.economic_activities.employment_rate} />
                <DataRow label="Avg Income" value={`KES ${fmt(loc.economic_activities.average_income_kes)}`} last />
              </Collapsible>
            )}
          </div>
        )}
        {tab === 'sublocs' && (
          <div style={{ padding: '10px 16px' }}>
            {subLocs.map(sl => (
              <div key={sl.code} onClick={() => onSubLoc(sl)}
                style={{
                  padding: '9px 12px', borderRadius: 8, cursor: 'pointer', marginBottom: 4,
                  border: '1px solid rgba(57,255,20,.2)', background: 'rgba(57,255,20,.04)',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  transition: 'all .15s'
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(57,255,20,.5)'; e.currentTarget.style.background = 'rgba(57,255,20,.08)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(57,255,20,.2)'; e.currentTarget.style.background = 'rgba(57,255,20,.04)' }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent2)' }}>{sl.name}</div>
                  <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>
                    Pop: {fmt(sl.population)} · {sl.mji_kumi?.length || 0} mji kumi · {(sl.languages || sl.dominant_language_groups || [])[0]}
                  </div>
                </div>
                <span style={{ color: 'var(--muted)' }}>›</span>
              </div>
            ))}
          </div>
        )}
        {tab === 'groups' && <GroupsPanel locationContext={ctx} />}
      </div>
    </div>
  )
}
