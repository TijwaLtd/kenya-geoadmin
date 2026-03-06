import React, { useState, useCallback } from 'react'
import { COUNTIES as RAW_COUNTIES } from './data/counties.js'
import { COUNTY_DETAIL } from './data/countyDetail.js'
import MapView from './components/MapView.jsx'
import SidePanel from './components/SidePanel.jsx'
import EditModal from './components/EditModal.jsx'

const MAP_MODES = [
  { key: 'counties', label: '🗺 Counties' },
  { key: 'voters', label: '🗳 Voters' },
  { key: 'economy', label: '💰 GDP' },
  { key: 'weather', label: '🌦 Rainfall' },
]

const TABS = [
  { key: 'map', label: '🗺 Map' },
  { key: 'stats', label: '📊 Stats' },
  { key: 'campaign', label: '🗳 Campaign' },
]

const fmt = n => {
  if (!n) return '0'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(0) + 'K'
  return n.toString()
}

export default function App() {
  const [counties, setCounties] = useState(RAW_COUNTIES)
  const [selectedCounty, setSelectedCounty] = useState(null)
  const [selectedSCIndex, setSelectedSCIndex] = useState(null)
  const [selectedWardIndex, setSelectedWardIndex] = useState(null)
  const [mapMode, setMapMode] = useState('counties')
  const [activeTab, setActiveTab] = useState('map')
  const [editCounty, setEditCounty] = useState(null)

  const totalVoters = counties.reduce((s, c) => s + c.registered_voters_2022, 0)

  const handleSelectCounty = useCallback((code) => {
    setSelectedCounty(code)
    setSelectedSCIndex(null)
    setSelectedWardIndex(null)
  }, [])

  const handleSelectSC = useCallback((countyCode, index) => {
    if (index === null) { setSelectedSCIndex(null); setSelectedWardIndex(null); return }
    setSelectedCounty(countyCode)
    setSelectedSCIndex(index)
    setSelectedWardIndex(null)
  }, [])

  const handleSelectWard = useCallback((countyCode, scIndex, wardIndex) => {
    if (wardIndex === null) { setSelectedWardIndex(null); return }
    setSelectedCounty(countyCode)
    setSelectedSCIndex(scIndex)
    setSelectedWardIndex(wardIndex)
  }, [])

  const handleOpenEdit = useCallback(() => {
    const county = counties.find(c => c.code === selectedCounty)
    if (county) setEditCounty(county)
  }, [counties, selectedCounty])

  const handleSave = useCallback((code, updates) => {
    setCounties(prev => prev.map(c => c.code === code ? { ...c, ...updates } : c))
  }, [])

  // Stats panel
  const StatsPanel = () => {
    const sorted = [...counties].sort((a, b) => b.registered_voters_2022 - a.registered_voters_2022)
    return (
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 12 }}>
            {/* National summary */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 16, gridColumn: '1/-1' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent)', marginBottom: 12 }}>🇰🇪 National Summary</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
                {[
                  { label: 'Total Voters', val: fmt(totalVoters), color: 'var(--accent2)' },
                  { label: 'Counties', val: '47', color: 'var(--accent)' },
                  { label: 'Sub-Counties', val: '290', color: 'var(--accent4)' },
                  { label: 'Wards', val: '1,451', color: 'var(--gold)' },
                ].map((item, i) => (
                  <div key={i} style={{ background: 'var(--surface2)', borderRadius: 8, padding: 10, textAlign: 'center' }}>
                    <div style={{ fontSize: 18, fontWeight: 800, color: item.color, fontFamily: "'Space Mono',monospace" }}>{item.val}</div>
                    <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>{item.label}</div>
                  </div>
                ))}
              </div>
            </div>
            {/* Top counties */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Top 10 by Voters
              </div>
              {sorted.slice(0, 10).map((c, i) => {
                const pct = (c.registered_voters_2022 / sorted[0].registered_voters_2022) * 100
                return (
                  <div key={c.code} onClick={() => { handleSelectCounty(c.code); setActiveTab('map') }}
                    style={{ marginBottom: 8, cursor: 'pointer' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
                      <span style={{ color: 'var(--text)' }}>{i+1}. {c.name}</span>
                      <span style={{ color: 'var(--accent2)', fontFamily: "'Space Mono',monospace", fontSize: 10 }}>
                        {fmt(c.registered_voters_2022)}
                      </span>
                    </div>
                    <div style={{ height: 3, background: 'var(--border)', borderRadius: 2 }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: 'var(--accent2)', borderRadius: 2 }} />
                    </div>
                  </div>
                )
              })}
            </div>
            {/* GDP top */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Top 10 by GDP (KES B)
              </div>
              {[...counties].sort((a,b)=>(b.economy?.county_gdp_kes_b||0)-(a.economy?.county_gdp_kes_b||0)).slice(0,10).map((c,i) => {
                const maxG = Math.max(...counties.map(x=>x.economy?.county_gdp_kes_b||0))
                const pct = ((c.economy?.county_gdp_kes_b||0)/maxG)*100
                return (
                  <div key={c.code} onClick={() => { handleSelectCounty(c.code); setActiveTab('map') }}
                    style={{ marginBottom: 8, cursor: 'pointer' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
                      <span>{i+1}. {c.name}</span>
                      <span style={{ color: 'var(--gold)', fontFamily: "'Space Mono',monospace", fontSize: 10 }}>{c.economy?.county_gdp_kes_b}B</span>
                    </div>
                    <div style={{ height: 3, background: 'var(--border)', borderRadius: 2 }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: 'var(--gold)', borderRadius: 2 }} />
                    </div>
                  </div>
                )
              })}
            </div>
            {/* Rainfall */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 10, textTransform: 'uppercase' }}>
                Rainfall by County (top 10)
              </div>
              {[...counties].sort((a,b)=>(b.weather?.annual_rainfall_mm||0)-(a.weather?.annual_rainfall_mm||0)).slice(0,10).map((c,i) => {
                const maxR = 2000
                const pct = Math.min(((c.weather?.annual_rainfall_mm||0)/maxR)*100,100)
                return (
                  <div key={c.code} onClick={() => { handleSelectCounty(c.code); setActiveTab('map') }}
                    style={{ marginBottom: 8, cursor: 'pointer' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
                      <span>{i+1}. {c.name}</span>
                      <span style={{ color: '#4488ff', fontFamily: "'Space Mono',monospace", fontSize: 10 }}>{c.weather?.annual_rainfall_mm}mm</span>
                    </div>
                    <div style={{ height: 3, background: 'var(--border)', borderRadius: 2 }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: '#4488ff', borderRadius: 2 }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Campaign panel
  const CampaignPanel = () => {
    const parties = {}
    counties.forEach(c => {
      const p = c.campaign_data?.dominant_party || 'Other'
      parties[p] = (parties[p] || 0) + 1
    })
    const sorted_p = Object.entries(parties).sort((a,b)=>b[1]-a[1])
    const PCOLORS = {UDA:'var(--accent)',ODM:'var(--accent3)',Jubilee:'var(--accent4)',Wiper:'var(--accent2)','Ford-Kenya':'var(--gold)',Other:'var(--muted)'}

    const allIssues = {}
    counties.forEach(c => {
      ;(c.campaign_data?.key_campaign_issues || []).forEach((issue,i) => {
        allIssues[issue] = (allIssues[issue] || 0) + (5 - Math.min(i, 4))
      })
    })
    const topIssues = Object.entries(allIssues).sort((a,b)=>b[1]-a[1]).slice(0,8)
    const maxScore = topIssues[0]?.[1] || 1

    return (
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 12 }}>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 12, textTransform: 'uppercase' }}>
                Party Dominance by County
              </div>
              {sorted_p.map(([party, count]) => (
                <div key={party} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
                    <span style={{ color: PCOLORS[party] || 'var(--muted)' }}>{party}</span>
                    <span style={{ fontFamily: "'Space Mono',monospace", fontSize: 10 }}>{count} counties</span>
                  </div>
                  <div style={{ height: 5, background: 'var(--border)', borderRadius: 3 }}>
                    <div style={{ height: '100%', width: `${(count/47)*100}%`, background: PCOLORS[party] || 'var(--muted)', borderRadius: 3 }} />
                  </div>
                </div>
              ))}
            </div>

            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 12, textTransform: 'uppercase' }}>
                Top Campaign Issues (National)
              </div>
              {topIssues.map(([issue, score]) => (
                <div key={issue} style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
                    <span>{issue}</span>
                    <span style={{ color: 'var(--accent)', fontFamily: "'Space Mono',monospace", fontSize: 10 }}>
                      {Math.round((score/maxScore)*100)}%
                    </span>
                  </div>
                  <div style={{ height: 4, background: 'var(--border)', borderRadius: 2 }}>
                    <div style={{ height: '100%', width: `${(score/maxScore)*100}%`, background: 'linear-gradient(90deg, var(--accent), var(--accent4))', borderRadius: 2 }} />
                  </div>
                </div>
              ))}
            </div>

            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 12, textTransform: 'uppercase' }}>
                Swing Counties
              </div>
              {counties.filter(c=>c.campaign_data?.close_race_probability==='High').map(c=>(
                <div key={c.code} onClick={()=>{handleSelectCounty(c.code);setActiveTab('map')}}
                  style={{ padding: '6px 0', borderBottom: '1px solid var(--border)', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                  <span>{c.name}</span>
                  <span style={{ color: 'var(--accent3)', fontFamily: "'Space Mono',monospace", fontSize: 10 }}>
                    {fmt(c.registered_voters_2022)} voters
                  </span>
                </div>
              ))}
            </div>

            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 12, textTransform: 'uppercase' }}>
                Voter Turnout Leaders (2022)
              </div>
              {[...counties].sort((a,b)=>parseInt(b.campaign_data?.voter_turnout_2022||0)-parseInt(a.campaign_data?.voter_turnout_2022||0)).slice(0,10).map((c,i)=>(
                <div key={c.code} onClick={()=>{handleSelectCounty(c.code);setActiveTab('map')}}
                  style={{ display:'flex',justifyContent:'space-between',padding:'5px 0',borderBottom:'1px solid rgba(26,58,82,0.4)',cursor:'pointer',fontSize:11 }}>
                  <span>{i+1}. {c.name}</span>
                  <span style={{color:'var(--accent2)',fontFamily:"'Space Mono',monospace",fontSize:10}}>{c.campaign_data?.voter_turnout_2022}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      {/* HEADER */}
      <header style={{
        background: 'linear-gradient(135deg, #050d14 0%, #0a1825 100%)',
        borderBottom: '1px solid var(--border)',
        padding: '8px 16px',
        display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0,
        boxShadow: '0 2px 20px rgba(0,229,255,0.06)'
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 34, height: 34, background: 'linear-gradient(135deg, var(--accent), var(--accent4))',
            borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16
          }}>🗺️</div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--accent)', letterSpacing: '0.3px' }}>
              Kenya GeoAdmin
            </div>
            <div style={{ fontSize: 9, color: 'var(--muted)', fontFamily: "'Space Mono',monospace" }}>
              v2.0 · Comprehensive Administrative Data
            </div>
          </div>
        </div>

        {/* Tab navigation */}
        <div style={{ display: 'flex', gap: 2, marginLeft: 8 }}>
          {TABS.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
              padding: '5px 12px', borderRadius: 6, cursor: 'pointer',
              fontSize: 11, fontWeight: 600, fontFamily: "'Sora',sans-serif",
              border: activeTab === tab.key ? 'none' : '1px solid var(--border)',
              background: activeTab === tab.key ? 'var(--accent)' : 'transparent',
              color: activeTab === tab.key ? 'var(--bg)' : 'var(--muted)',
              transition: 'all 0.2s'
            }}>{tab.label}</button>
          ))}
        </div>

        {/* Map mode buttons — only on map tab */}
        {activeTab === 'map' && (
          <div style={{ display: 'flex', gap: 2, marginLeft: 8 }}>
            {MAP_MODES.map(m => (
              <button key={m.key} onClick={() => setMapMode(m.key)} style={{
                padding: '4px 10px', borderRadius: 5, cursor: 'pointer',
                fontSize: 10, fontWeight: 600, fontFamily: "'Sora',sans-serif",
                border: mapMode === m.key ? 'none' : '1px solid var(--border)',
                background: mapMode === m.key ? 'rgba(0,229,255,0.15)' : 'transparent',
                color: mapMode === m.key ? 'var(--accent)' : 'var(--muted)',
                transition: 'all 0.2s'
              }}>{m.label}</button>
            ))}
          </div>
        )}

        {/* Stats chips */}
        <div style={{ display: 'flex', gap: 10, marginLeft: 'auto', flexWrap: 'wrap' }}>
          {[
            { label: 'Counties', val: '47' },
            { label: 'Sub-Counties', val: '290' },
            { label: 'Wards', val: '1,451' },
            { label: 'Voters', val: fmt(totalVoters) },
          ].map(s => (
            <div key={s.label} style={{
              background: 'var(--surface2)', border: '1px solid var(--border)',
              borderRadius: 20, padding: '3px 10px', fontSize: 10,
              fontFamily: "'Space Mono',monospace"
            }}>
              {s.label}: <span style={{ color: 'var(--accent)', fontWeight: 700 }}>{s.val}</span>
            </div>
          ))}
        </div>
      </header>

      {/* MAIN */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Map Tab */}
        {activeTab === 'map' && (
          <>
            <MapView
              counties={counties}
              selectedCounty={selectedCounty}
              mapMode={mapMode}
              onSelectCounty={handleSelectCounty}
            />
            <SidePanel
              counties={counties}
              selectedCounty={selectedCounty}
              selectedSCIndex={selectedSCIndex}
              selectedWardIndex={selectedWardIndex}
              onSelectCounty={handleSelectCounty}
              onSelectSC={handleSelectSC}
              onSelectWard={handleSelectWard}
              onOpenEdit={handleOpenEdit}
            />
          </>
        )}

        {/* Stats Tab */}
        {activeTab === 'stats' && <StatsPanel />}

        {/* Campaign Tab */}
        {activeTab === 'campaign' && <CampaignPanel />}
      </div>

      {/* Edit Modal */}
      {editCounty && (
        <EditModal
          county={editCounty}
          onClose={() => setEditCounty(null)}
          onSave={handleSave}
        />
      )}
    </div>
  )
}
