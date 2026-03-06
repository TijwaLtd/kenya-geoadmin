import React, { useState, useEffect, useMemo } from 'react'
import { COUNTY_DETAIL } from '../data/countyDetail.js'
import { getWardLocations } from '../data/locationData.js'
import {
  KPIGrid, PersonCard, DataRow, TagList, ProgressBar,
  IssueBar, Collapsible, SectionHeader, WeatherCard, Button
} from './UI.jsx'
import GroupsPanel from './GroupsPanel.jsx'
import { LocationDetail, SubLocationDetail, MjiKumiDetail } from './LocationHierarchy.jsx'

function fmt(n) {
  if (!n) return '0'
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(0) + 'K'
  return n.toString()
}

function SubTabs({ tabs, active, onChange }) {
  return (
    <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', background: 'var(--surface)', flexShrink: 0 }}>
      {tabs.map(t => (
        <div key={t.key} onClick={() => onChange(t.key)} style={{
          flex: 1, padding: '8px 4px', textAlign: 'center', cursor: 'pointer',
          fontSize: 11, fontWeight: active === t.key ? 700 : 400, whiteSpace: 'nowrap',
          color: active === t.key ? 'var(--accent)' : 'var(--muted)',
          borderBottom: active === t.key ? '2px solid var(--accent)' : '2px solid transparent',
          transition: 'all .15s'
        }}>{t.label}</div>
      ))}
    </div>
  )
}

function CountyList({ counties, onSelect }) {
  const sorted = [...counties].sort((a, b) => b.registered_voters_2022 - a.registered_voters_2022)
  return (
    <div>
      {sorted.map(c => (
        <div key={c.code} onClick={() => onSelect(c.code)}
          style={{ padding: '11px 16px', borderBottom: '1px solid var(--border)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, transition: 'background 0.15s' }}
          onMouseEnter={e => e.currentTarget.style.background = 'var(--surface2)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          <div style={{ fontFamily: "'Space Mono',monospace", fontSize: 9, color: 'var(--muted)', width: 52 }}>{c.code}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: 13 }}>{c.name}</div>
            <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>{c.sub_count} sub-counties · {c.ward_count} wards</div>
          </div>
          <div style={{ fontSize: 10, fontFamily: "'Space Mono',monospace", color: 'var(--accent)' }}>{fmt(c.registered_voters_2022)} ›</div>
        </div>
      ))}
    </div>
  )
}

function CountyDetail({ county, onSelectSC }) {
  const [tab, setTab] = useState('info')
  const scs = COUNTY_DETAIL[county.code] || []
  const ctx = { level: 'county', code: county.code, name: county.name, county: county.code }
  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <SubTabs tabs={[{key:'info',label:'ℹ Info'},{key:'scs',label:`🏘 Sub-Cos (${scs.length})`},{key:'groups',label:'🤝 Groups'}]} active={tab} onChange={setTab} />
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {tab === 'info' && (<div className="fade-in">
          <KPIGrid items={[{label:'Population',value:fmt(county.population),sub:'Estimated'},{label:'Reg. Voters 2022',value:fmt(county.registered_voters_2022),color:'var(--accent2)'},{label:'Sub-Counties',value:scs.length,color:'var(--accent4)'},{label:'GDP (KES B)',value:county.economy?.county_gdp_kes_b,color:'var(--gold)'}]} />
          <Collapsible icon="👑" title="Leadership" defaultOpen>
            <PersonCard name={county.governor?.name} role="Governor" party={county.governor?.party} emoji="👨‍💼" />
            <PersonCard name={county.senator?.name} role="Senator" party={county.senator?.party} emoji="🏛️" />
            <PersonCard name={county.women_representative?.name} role="Women Rep" party={county.women_representative?.party} emoji="👩‍💼" />
            <div style={{marginTop:8,marginBottom:6,fontSize:11,color:'var(--muted)',fontWeight:700}}>COUNTY OFFICIALS</div>
            {Object.entries(county.county_leaders||{}).map(([k,v],i,arr)=>(<DataRow key={k} label={k.replace(/_/g,' ')} value={v} last={i===arr.length-1} />))}
          </Collapsible>
          <Collapsible icon="🌦" title="Weather & Climate"><WeatherCard weather={county.weather} /></Collapsible>
          <Collapsible icon="💰" title="Economy">
            <TagList items={county.economy?.primary_activities} variant="green" />
            <div style={{marginTop:10}}><DataRow label="County GDP" value={`KES ${county.economy?.county_gdp_kes_b}B`} /><DataRow label="Unemployment" value={county.economy?.unemployment_rate} /><DataRow label="Poverty Rate" value={county.economy?.poverty_rate} last /></div>
          </Collapsible>
          <Collapsible icon="🏗️" title="Infrastructure">
            <ProgressBar label="Electricity" value={parseInt(county.infrastructure?.electricity_coverage)} max={100} unit="%" color="var(--gold)" />
            <ProgressBar label="Water" value={parseInt(county.infrastructure?.water_coverage)} max={100} unit="%" color="var(--accent)" />
            <DataRow label="Hospitals (L4)" value={county.infrastructure?.hospitals_level4} /><DataRow label="Secondary Schools" value={county.infrastructure?.secondary_schools} last />
          </Collapsible>
          <Collapsible icon="🗳️" title="Campaign Data">
            <DataRow label="Polling Stations" value={county.campaign_data?.total_polling_stations} /><DataRow label="Dominant Party" value={county.campaign_data?.dominant_party} /><DataRow label="Turnout 2022" value={county.campaign_data?.voter_turnout_2022} last />
            <div style={{marginTop:10,fontSize:11,color:'var(--muted)',fontWeight:700,marginBottom:6}}>KEY ISSUES</div>
            {(county.campaign_data?.key_campaign_issues||[]).map((issue,i)=>(<IssueBar key={i} issue={issue} score={90-i*12} index={i} />))}
          </Collapsible>
        </div>)}
        {tab === 'scs' && (<div className="fade-in">{scs.map((sc,i)=>(<div key={sc.code} onClick={()=>onSelectSC(county.code,i)} style={{padding:'10px 16px',borderBottom:'1px solid var(--border)',cursor:'pointer',display:'flex',alignItems:'center',gap:8,transition:'background 0.15s'}} onMouseEnter={e=>e.currentTarget.style.background='var(--surface2)'} onMouseLeave={e=>e.currentTarget.style.background='transparent'}><div style={{flex:1}}><div style={{fontWeight:600,fontSize:12}}>{sc.name}</div><div style={{fontSize:10,color:'var(--muted)',marginTop:2}}>{sc.wards?.length||0} wards · Pop: {fmt(sc.population)} · Voters: {fmt(sc.registered_voters_2022)}</div></div><span style={{color:'var(--muted)'}}>›</span></div>))}</div>)}
        {tab === 'groups' && <GroupsPanel locationContext={ctx} />}
      </div>
    </div>
  )
}

function SCDetail({ county, sc, scIndex, onSelectWard }) {
  const [tab, setTab] = useState('info')
  const ctx = { level: 'sub_county', code: sc.code, name: sc.name, county: county.code, sub_county: sc.code }
  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <SubTabs tabs={[{key:'info',label:'ℹ Info'},{key:'wards',label:`🗳 Wards (${sc.wards?.length||0})`},{key:'groups',label:'🤝 Groups'}]} active={tab} onChange={setTab} />
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {tab === 'info' && (<div className="fade-in">
          <KPIGrid items={[{label:'Population',value:fmt(sc.population)},{label:'Reg. Voters 2022',value:fmt(sc.registered_voters_2022),color:'var(--accent2)'},{label:'Wards',value:sc.wards?.length||0,color:'var(--accent4)'}]} />
          <Collapsible icon="👑" title="Leadership" defaultOpen>
            <PersonCard name={sc.mp?.name} role="Member of Parliament" party={sc.mp?.party} emoji="🏛️" />
            <div style={{marginTop:8,fontSize:11,color:'var(--muted)',fontWeight:700,marginBottom:6}}>OFFICIALS</div>
            {Object.entries(sc.leaders||{}).map(([k,v],i,arr)=>(<DataRow key={k} label={k.replace(/_/g,' ')} value={v} last={i===arr.length-1} />))}
          </Collapsible>
          {sc.economic_highlights?.length>0&&<Collapsible icon="💰" title="Economic Highlights"><TagList items={sc.economic_highlights} variant="green" /></Collapsible>}
        </div>)}
        {tab === 'wards' && (<div className="fade-in">{(sc.wards||[]).map((w,wi)=>(<div key={w.code} onClick={()=>onSelectWard(county.code,scIndex,wi)} style={{padding:'10px 16px',borderBottom:'1px solid var(--border)',cursor:'pointer',display:'flex',alignItems:'center',gap:8,transition:'background 0.15s'}} onMouseEnter={e=>e.currentTarget.style.background='var(--surface2)'} onMouseLeave={e=>e.currentTarget.style.background='transparent'}><div style={{flex:1}}><div style={{fontWeight:600,fontSize:12}}>{w.name}</div><div style={{fontSize:10,color:'var(--muted)',marginTop:2}}>Pop: {fmt(w.population)} · Voters: {fmt(w.registered_voters_2022)} · {w.location_count||0} locs</div></div><span style={{color:'var(--muted)'}}>›</span></div>))}</div>)}
        {tab === 'groups' && <GroupsPanel locationContext={ctx} />}
      </div>
    </div>
  )
}

function WardDetail({ county, sc, ward, onSelectLocation }) {
  const [tab, setTab] = useState('info')
  const [locations, setLocations] = useState(null)
  const ctx = { level: 'ward', code: ward.code, name: ward.name, county: county.code, sub_county: sc.code, ward: ward.code }
  useEffect(() => {
    if (tab === 'locations' && locations === null) setLocations(getWardLocations(county.code, ward.code))
  }, [tab])
  const locCount = ward.location_count || 0
  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <SubTabs tabs={[{key:'info',label:'ℹ Info'},{key:'locations',label:`📌 Locs (${locCount})`},{key:'groups',label:'🤝 Groups'}]} active={tab} onChange={setTab} />
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {tab === 'info' && (<div className="fade-in">
          <KPIGrid items={[{label:'Population',value:fmt(ward.population)},{label:'Reg. Voters',value:fmt(ward.registered_voters_2022),color:'var(--accent2)'},{label:'Polling Stations',value:ward.campaign_data?.polling_stations||'—',color:'var(--accent4)'},{label:'Turnout 2022',value:ward.campaign_data?.voter_turnout_2022||'—',color:'var(--gold)'}]} />
          <Collapsible icon="👑" title="Leadership" defaultOpen>
            <PersonCard name={ward.mca?.name} role="MCA" party={ward.mca?.party} emoji="🏛️" />
            {Object.entries(ward.leaders||{}).map(([k,v],i,arr)=>(<DataRow key={k} label={k.replace(/_/g,' ')} value={v} last={i===arr.length-1} />))}
          </Collapsible>
          <Collapsible icon="🌦" title="Weather"><WeatherCard weather={ward.weather} /></Collapsible>
          <Collapsible icon="💰" title="Economic Activities">
            <TagList items={ward.economic_activities?.primary} variant="green" />
            <div style={{marginTop:10}}><DataRow label="Avg Monthly Income" value={`KES ${(ward.economic_activities?.average_income_kes||0).toLocaleString()}`} /><DataRow label="Employment Rate" value={ward.economic_activities?.employment_rate} last /></div>
          </Collapsible>
          <Collapsible icon="🗳️" title="Campaign Data">
            <DataRow label="Polling Stations" value={ward.campaign_data?.polling_stations} /><DataRow label="Swing Potential" value={ward.campaign_data?.swing_potential} /><DataRow label="Turnout 2022" value={ward.campaign_data?.voter_turnout_2022} last />
            <div style={{marginTop:10,fontSize:11,color:'var(--muted)',fontWeight:700,marginBottom:6}}>KEY ISSUES</div>
            {(ward.campaign_data?.key_issues||[]).map((issue,i)=>(<IssueBar key={i} issue={issue} score={90-i*12} index={i} />))}
          </Collapsible>
        </div>)}
        {tab === 'locations' && (<div className="fade-in" style={{padding:'10px 16px'}}>
          {locations===null ? <div style={{padding:20,textAlign:'center',color:'var(--text2)',fontSize:12}}>Loading locations…</div>
          : locations.length===0 ? <div style={{padding:20,textAlign:'center',color:'var(--muted)',fontSize:12}}>No location data available</div>
          : locations.map(loc=>(<div key={loc.code} onClick={()=>onSelectLocation(loc)} style={{padding:'9px 12px',borderRadius:8,cursor:'pointer',marginBottom:4,border:'1px solid rgba(0,229,255,.2)',background:'rgba(0,229,255,.04)',display:'flex',justifyContent:'space-between',alignItems:'center',transition:'all .15s'}} onMouseEnter={e=>{e.currentTarget.style.borderColor='rgba(0,229,255,.5)';e.currentTarget.style.background='rgba(0,229,255,.08)'}} onMouseLeave={e=>{e.currentTarget.style.borderColor='rgba(0,229,255,.2)';e.currentTarget.style.background='rgba(0,229,255,.04)'}}><div><div style={{fontSize:12,fontWeight:600,color:'var(--accent)'}}>{loc.name}</div><div style={{fontSize:10,color:'var(--muted)',marginTop:2}}>Pop: {fmt(loc.population)} · {loc.sub_locations?.length||0} sub-locs · {(loc.languages||loc.dominant_language_groups||[])[0]}</div>{loc.chief?.name&&<div style={{fontSize:10,color:'var(--text2)',marginTop:1}}>👮 Chief: {loc.chief.name}</div>}</div><span style={{color:'var(--muted)'}}>›</span></div>))}
        </div>)}
        {tab === 'groups' && <GroupsPanel locationContext={ctx} />}
      </div>
    </div>
  )
}

function SearchResults({ results, onSelect }) {
  const icons = { county: '🏛️', sc: '🏢', ward: '🏘️' }
  if (results.length === 0) return <div style={{padding:30,textAlign:'center',color:'var(--muted)',fontSize:12}}>No results found</div>
  return <div>{results.map((r,i)=>(<div key={i} onClick={()=>onSelect(r)} style={{padding:'10px 16px',borderBottom:'1px solid var(--border)',cursor:'pointer',display:'flex',alignItems:'center',gap:10,transition:'background 0.15s'}} onMouseEnter={e=>e.currentTarget.style.background='var(--surface2)'} onMouseLeave={e=>e.currentTarget.style.background='transparent'}><span style={{fontSize:16}}>{icons[r.type]}</span><div style={{flex:1}}><div style={{fontWeight:600,fontSize:12}}>{r.name}</div><div style={{fontSize:10,color:'var(--muted)'}}>{r.sub}</div></div><div style={{fontSize:9,fontFamily:"'Space Mono',monospace",color:'var(--muted)'}}>{r.code}</div></div>))}</div>
}

export default function SidePanel({ counties, selectedCounty, selectedSCIndex, selectedWardIndex, onSelectCounty, onSelectSC, onSelectWard, onOpenEdit }) {
  const [search, setSearch] = useState('')
  const [selectedLocation, setSelectedLocation] = useState(null)
  const [selectedSubLoc, setSelectedSubLoc] = useState(null)
  const [selectedMji, setSelectedMji] = useState(null)

  const county = selectedCounty ? counties.find(c => c.code === selectedCounty) : null
  const sc = (county && selectedSCIndex !== null) ? (COUNTY_DETAIL[county.code]||[])[selectedSCIndex] : null
  const ward = (sc && selectedWardIndex !== null) ? sc.wards?.[selectedWardIndex] : null

  useEffect(() => { setSelectedLocation(null); setSelectedSubLoc(null); setSelectedMji(null) }, [selectedWardIndex, selectedSCIndex, selectedCounty])

  const breadcrumbs = [
    { label: '🇰🇪 Kenya', onClick: () => { onSelectCounty(null); setSearch('') } },
    ...(county ? [{ label: county.name, onClick: () => { onSelectSC(null); setSelectedLocation(null); setSelectedSubLoc(null); setSelectedMji(null) } }] : []),
    ...(sc ? [{ label: sc.name, onClick: () => { onSelectWard(null); setSelectedLocation(null); setSelectedSubLoc(null); setSelectedMji(null) } }] : []),
    ...(ward ? [{ label: ward.name, onClick: () => { setSelectedLocation(null); setSelectedSubLoc(null); setSelectedMji(null) } }] : []),
    ...(selectedLocation ? [{ label: selectedLocation.name, onClick: () => { setSelectedSubLoc(null); setSelectedMji(null) } }] : []),
    ...(selectedSubLoc ? [{ label: selectedSubLoc.name, onClick: () => setSelectedMji(null) }] : []),
    ...(selectedMji ? [{ label: selectedMji.name, onClick: null }] : []),
  ]

  const searchResults = useMemo(() => {
    if (!search) return []
    const v = search.toLowerCase(); const results = []
    counties.forEach(c => {
      if (c.name.toLowerCase().includes(v)) results.push({ type:'county', name:c.name, code:c.code, sub:`County · ${c.sub_count} sub-counties`, ccode:c.code, sci:null, wi:null })
      const scs = COUNTY_DETAIL[c.code]||[]
      scs.forEach((sc,sci) => {
        if (sc.name.toLowerCase().includes(v)) results.push({ type:'sc', name:sc.name, code:sc.code, sub:`Sub-County · ${c.name}`, ccode:c.code, sci, wi:null })
        ;(sc.wards||[]).forEach((w,wi) => { if (w.name.toLowerCase().includes(v)) results.push({ type:'ward', name:w.name, code:w.code, sub:`Ward · ${sc.name}, ${c.name}`, ccode:c.code, sci, wi }) })
      })
    })
    return results.slice(0, 60)
  }, [search, counties])

  const handleSearchSelect = r => { setSearch(''); onSelectCounty(r.ccode); if (r.sci!==null) onSelectSC(r.ccode,r.sci); if (r.wi!==null) onSelectWard(r.ccode,r.sci,r.wi) }

  let panelTitle = 'Select a County', panelSub = 'Click any county on the map'
  if (selectedMji) { panelTitle=selectedMji.name; panelSub=selectedMji.code }
  else if (selectedSubLoc) { panelTitle=selectedSubLoc.name; panelSub=selectedSubLoc.code }
  else if (selectedLocation) { panelTitle=selectedLocation.name; panelSub=selectedLocation.code }
  else if (ward) { panelTitle=ward.name; panelSub=ward.code }
  else if (sc) { panelTitle=sc.name; panelSub=sc.code }
  else if (county) { panelTitle=county.name; panelSub=county.code }

  const showMji = !!selectedMji
  const showSubLoc = !showMji && !!selectedSubLoc
  const showLoc = !showMji && !showSubLoc && !!selectedLocation
  const showWard = !showLoc && !!ward
  const showSC = !showWard && !!sc
  const showCounty = !showSC && !!county

  return (
    <div style={{ width: 400, minWidth: 320, background: 'var(--surface)', borderLeft: '1px solid var(--border)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', background: 'var(--surface2)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{panelTitle}</div>
          <div style={{ fontSize: 10, color: 'var(--muted)', fontFamily: "'Space Mono',monospace", marginTop: 2 }}>{panelSub}</div>
        </div>
        {county && <Button variant="ghost" onClick={onOpenEdit} style={{ padding: '4px 8px', fontSize: 11, flexShrink: 0, marginLeft: 8 }}>✏️ Edit</Button>}
      </div>
      <div style={{ padding: '6px 16px', borderBottom: '1px solid var(--border)', fontSize: 10, fontFamily: "'Space Mono',monospace", color: 'var(--muted)', display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center', flexShrink: 0 }}>
        {breadcrumbs.map((bc,i) => (
          <React.Fragment key={i}>
            {i>0 && <span style={{color:'var(--border2)'}}>›</span>}
            <span onClick={bc.onClick} style={{ color: bc.onClick?'var(--accent)':'var(--text)', cursor: bc.onClick?'pointer':'default', maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{bc.label}</span>
          </React.Fragment>
        ))}
      </div>
      {!selectedMji && !selectedSubLoc && !selectedLocation && (
        <div style={{ padding: '8px 16px', borderBottom: '1px solid var(--border)', background: 'var(--surface2)', flexShrink: 0 }}>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Search counties, sub-counties, wards..."
            style={{ width:'100%', background:'var(--surface)', border:'1px solid var(--border)', borderRadius:6, padding:'7px 12px', color:'var(--text)', fontSize:11, fontFamily:"'Sora',sans-serif", outline:'none' }}
            onFocus={e=>e.target.style.borderColor='var(--accent)'} onBlur={e=>e.target.style.borderColor='var(--border)'} />
        </div>
      )}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        {search ? <SearchResults results={searchResults} onSelect={handleSearchSelect} />
        : showMji ? <MjiKumiDetail mji={selectedMji} subLoc={selectedSubLoc} loc={selectedLocation} ward={ward} sc={sc} county={county} onBack={()=>setSelectedMji(null)} />
        : showSubLoc ? <SubLocationDetail subLoc={selectedSubLoc} loc={selectedLocation} ward={ward} sc={sc} county={county} onBack={()=>setSelectedSubLoc(null)} onMji={mj=>setSelectedMji(mj)} />
        : showLoc ? <LocationDetail loc={selectedLocation} ward={ward} sc={sc} county={county} onBack={()=>setSelectedLocation(null)} onSubLoc={sl=>setSelectedSubLoc(sl)} />
        : showWard ? <WardDetail county={county} sc={sc} ward={ward} onSelectLocation={loc=>setSelectedLocation(loc)} />
        : showSC ? <SCDetail county={county} sc={sc} scIndex={selectedSCIndex} onSelectWard={onSelectWard} />
        : showCounty ? <CountyDetail county={county} onSelectSC={onSelectSC} />
        : <CountyList counties={counties} onSelect={onSelectCounty} />}
      </div>
    </div>
  )
}
