import React, { useEffect, useRef, useState, useCallback } from 'react'
import { useLeaflet } from '../hooks/useLeaflet.js'

const GEOJSON_URL = 'https://raw.githubusercontent.com/mikelmaron/kenya-election-data/master/data/counties.geojson'

function interpolateColor(c1, c2, t) {
  const hex = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)]
  const [r1,g1,b1] = hex(c1); const [r2,g2,b2] = hex(c2)
  return `rgb(${Math.round(r1+(r2-r1)*t)},${Math.round(g1+(g2-g1)*t)},${Math.round(b1+(b2-b1)*t)})`
}

const PARTY_FILL = {
  UDA:'#0d3d5e', ODM:'#5e1a0a', Jubilee:'#2a0a5e', Wiper:'#0a5e1a',
  'Ford-Kenya':'#4a3a0a', NARC:'#0a4a3a', CCM:'#4e0a3a', DP:'#3a4e0a', KPU:'#4e3a0a', ANC:'#0a4e4e'
}

function getCountyFill(county, mode, maxVoters, maxGDP) {
  if (!county) return '#0a1825'
  if (mode === 'voters') {
    return interpolateColor('#661500', '#00e5ff', county.registered_voters_2022 / maxVoters)
  }
  if (mode === 'economy') {
    const gdp = county.economy?.county_gdp_kes_b || 0
    return interpolateColor('#0a1825', '#39ff14', Math.min(gdp / maxGDP, 1))
  }
  if (mode === 'weather') {
    const rain = county.weather?.annual_rainfall_mm || 0
    return interpolateColor('#5e2200', '#0044cc', Math.min(rain / 2000, 1))
  }
  // Default: party-tinted
  const party = county.campaign_data?.dominant_party || ''
  return PARTY_FILL[party] || '#0a1825'
}

const LEGEND_CONFIG = {
  counties: { title: 'County Boundaries', items: [['#00e5ff','Selected'],['#0a1825','County'],['#1a3a52','Border']] },
  voters: { title: 'Voter Registration', items: [['#00e5ff','High voters (>2M)'],['#ff6b35','Low voters (<200K)']] },
  economy: { title: 'County GDP (KES B)', items: [['#39ff14','High GDP (>200B)'],['#0a1825','Low GDP (<20B)']] },
  weather: { title: 'Annual Rainfall', items: [['#0044cc','High >1500mm'],['#5e2200','Low <300mm']] },
}

export default function MapView({ counties, selectedCounty, mapMode, onSelectCounty }) {
  const mapRef = useRef(null)
  const mapInstance = useRef(null)
  const geoLayerRef = useRef(null)
  const markerLayerRef = useRef(null)
  const L = useLeaflet()
  const [geoJson, setGeoJson] = useState(null)
  const [geoError, setGeoError] = useState(false)

  const maxVoters = Math.max(...counties.map(c => c.registered_voters_2022))
  const maxGDP = Math.max(...counties.map(c => c.economy?.county_gdp_kes_b || 0))

  const findCountyByName = useCallback((name) => {
    if (!name) return null
    const n = name.toLowerCase().replace(/[^a-z ]/g, '')
    return counties.find(c => {
      const cn = c.name.toLowerCase().replace(/[^a-z ]/g, '')
      return cn === n || n.includes(cn) || cn.includes(n)
    })
  }, [counties])

  // Initialize map only when L is loaded
  useEffect(() => {
    if (!L || !mapRef.current || mapInstance.current) return

    const map = L.map(mapRef.current, {
      center: [0.2, 37.8],
      zoom: 6,
      zoomControl: true,
      attributionControl: false,
    })

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '©OpenStreetMap contributors ©CARTO',
      maxZoom: 19,
      subdomains: 'abcd',
    }).addTo(map)

    L.control.attribution({ position: 'bottomright', prefix: false }).addTo(map)

    mapInstance.current = map

    // Fetch GeoJSON
    fetch(GEOJSON_URL)
      .then(r => r.ok ? r.json() : null)
      .catch(() => null)
      .then(data => {
        if (data) setGeoJson(data)
        else setGeoError(true)
      })

    return () => {
      map.remove()
      mapInstance.current = null
    }
  }, [L])

  // Render GeoJSON layer when data is ready
  useEffect(() => {
    if (!L || !mapInstance.current || !geoJson) return

    const map = mapInstance.current

    if (geoLayerRef.current) {
      geoLayerRef.current.remove()
    }

    geoLayerRef.current = L.geoJSON(geoJson, {
      style: feat => {
        const name = feat.properties?.COUNTY_NAM || feat.properties?.county_name || feat.properties?.Name || ''
        const county = findCountyByName(name)
        const isSelected = county && county.code === selectedCounty
        return {
          fillColor: isSelected ? 'rgba(0,229,255,0.3)' : getCountyFill(county, mapMode, maxVoters, maxGDP),
          color: isSelected ? '#00e5ff' : '#1a3a52',
          weight: isSelected ? 2.5 : 1.5,
          fillOpacity: 0.8,
          opacity: 1,
        }
      },
      onEachFeature: (feat, layer) => {
        const name = feat.properties?.COUNTY_NAM || feat.properties?.county_name || feat.properties?.Name || ''
        const county = findCountyByName(name)
        if (!county) return

        layer.on('click', () => onSelectCounty(county.code))

        layer.on('mouseover', function (e) {
          if (county.code !== selectedCounty) {
            this.setStyle({ weight: 2.5, color: '#00e5ff', fillOpacity: 0.9 })
          }
          // Tooltip
          L.popup({ closeButton: false, offset: [0, -4], className: '' })
            .setLatLng(e.latlng)
            .setContent(`
              <div>
                <div style="font-size:13px;font-weight:800;color:#00e5ff;margin-bottom:8px;">${county.name}</div>
                <div style="font-size:10px;color:#5a8a9f;margin-bottom:2px;">Population: <b style="color:#e2f4ff;">${(county.population/1e6).toFixed(2)}M</b></div>
                <div style="font-size:10px;color:#5a8a9f;margin-bottom:2px;">Voters 2022: <b style="color:#39ff14;">${(county.registered_voters_2022/1e6).toFixed(2)}M</b></div>
                <div style="font-size:10px;color:#5a8a9f;margin-bottom:2px;">Governor: <b style="color:#c084fc;">${county.governor?.name || '—'}</b></div>
                <div style="font-size:10px;color:#5a8a9f;">GDP: <b style="color:#ffd700;">KES ${county.economy?.county_gdp_kes_b}B</b></div>
              </div>
            `)
            .openOn(map)
        })

        layer.on('mouseout', function () {
          if (county.code !== selectedCounty) {
            this.setStyle({
              fillColor: getCountyFill(county, mapMode, maxVoters, maxGDP),
              color: '#1a3a52', weight: 1.5, fillOpacity: 0.8
            })
          }
          map.closePopup()
        })
      }
    }).addTo(map)

  }, [L, geoJson, mapMode, selectedCounty, findCountyByName, maxVoters, maxGDP, onSelectCounty])

  // Fallback circle markers if no GeoJSON
  useEffect(() => {
    if (!L || !mapInstance.current || !geoError) return
    const map = mapInstance.current
    if (markerLayerRef.current) markerLayerRef.current.remove()
    const group = L.layerGroup()
    counties.forEach(c => {
      const r = 8 + (c.registered_voters_2022 / maxVoters) * 20
      L.circleMarker([c.lat, c.lng], {
        radius: r, fillColor: c.code === selectedCounty ? '#00e5ff' : '#1a5a7f',
        color: '#1a3a52', weight: 1, fillOpacity: 0.7
      }).on('click', () => onSelectCounty(c.code)).addTo(group)
    })
    group.addTo(map)
    markerLayerRef.current = group
  }, [L, geoError, counties, selectedCounty, mapMode, maxVoters, onSelectCounty])

  // Fly to selected county
  useEffect(() => {
    if (!L || !mapInstance.current) return
    const map = mapInstance.current
    if (selectedCounty) {
      const county = counties.find(c => c.code === selectedCounty)
      if (county) map.flyTo([county.lat, county.lng], 9, { duration: 1.2, easeLinearity: 0.5 })
    } else {
      map.flyTo([0.2, 37.8], 6, { duration: 1.0 })
    }
  }, [L, selectedCounty, counties])

  const legend = LEGEND_CONFIG[mapMode] || LEGEND_CONFIG.counties

  return (
    <div style={{ flex: 1, position: 'relative' }}>
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />

      {/* Legend */}
      <div style={{
        position: 'absolute', bottom: 30, left: 10, zIndex: 1000,
        background: 'rgba(10,24,37,0.92)', border: '1px solid var(--border)',
        borderRadius: 10, padding: '10px 14px', fontSize: 11,
        backdropFilter: 'blur(12px)', minWidth: 180,
        boxShadow: '0 4px 20px rgba(0,0,0,0.5)'
      }}>
        <div style={{ fontWeight: 700, color: 'var(--accent)', marginBottom: 8, fontSize: 12 }}>
          {legend.title}
        </div>
        {legend.items.map(([color, label], i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: color, border: '1px solid rgba(255,255,255,0.2)' }} />
            <span style={{ color: 'var(--muted)' }}>{label}</span>
          </div>
        ))}
      </div>

      {/* Loading indicator */}
      {!L && (
        <div style={{
          position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(5,13,20,0.8)', zIndex: 500, flexDirection: 'column', gap: 12
        }}>
          <div className="spinner" />
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>Loading map...</div>
        </div>
      )}
    </div>
  )
}
