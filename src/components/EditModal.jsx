import React, { useState, useEffect } from 'react'
import { Button } from './UI.jsx'

export default function EditModal({ county, onClose, onSave }) {
  const [form, setForm] = useState({})

  useEffect(() => {
    if (!county) return
    setForm({
      governor_name: county.governor?.name || '',
      governor_party: county.governor?.party || '',
      senator_name: county.senator?.name || '',
      senator_party: county.senator?.party || '',
      women_rep_name: county.women_representative?.name || '',
      women_rep_party: county.women_representative?.party || '',
      gdp: county.economy?.county_gdp_kes_b || '',
      dominant_party: county.campaign_data?.dominant_party || '',
      key_issues: (county.campaign_data?.key_campaign_issues || []).join(', '),
      econ_activities: (county.economy?.primary_activities || []).join(', '),
      main_crops: (county.agriculture?.main_crops || []).join(', '),
      electricity: county.infrastructure?.electricity_coverage || '',
      water: county.infrastructure?.water_coverage || '',
    })
  }, [county])

  if (!county) return null

  const update = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const handleSave = () => {
    onSave(county.code, {
      governor: { ...county.governor, name: form.governor_name, party: form.governor_party },
      senator: { ...county.senator, name: form.senator_name, party: form.senator_party },
      women_representative: { ...county.women_representative, name: form.women_rep_name, party: form.women_rep_party },
      economy: {
        ...county.economy,
        county_gdp_kes_b: parseFloat(form.gdp) || 0,
        primary_activities: form.econ_activities.split(',').map(s => s.trim()).filter(Boolean),
      },
      agriculture: { ...county.agriculture, main_crops: form.main_crops.split(',').map(s => s.trim()).filter(Boolean) },
      campaign_data: {
        ...county.campaign_data,
        dominant_party: form.dominant_party,
        key_campaign_issues: form.key_issues.split(',').map(s => s.trim()).filter(Boolean),
      },
      infrastructure: {
        ...county.infrastructure,
        electricity_coverage: form.electricity,
        water_coverage: form.water,
      }
    })
    onClose()
  }

  const InputField = ({ label, field, half }) => (
    <div style={{ gridColumn: half ? 'span 1' : 'span 2', marginBottom: 12 }}>
      <label style={{ display: 'block', fontSize: 10, color: 'var(--muted)', marginBottom: 4, fontFamily: "'Space Mono',monospace", textTransform: 'uppercase' }}>
        {label}
      </label>
      <input
        value={form[field] || ''}
        onChange={e => update(field, e.target.value)}
        style={{
          width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)',
          borderRadius: 6, padding: '7px 10px', color: 'var(--text)', fontSize: 12,
          fontFamily: "'Sora',sans-serif", outline: 'none'
        }}
        onFocus={e => e.target.style.borderColor = 'var(--accent)'}
        onBlur={e => e.target.style.borderColor = 'var(--border)'}
      />
    </div>
  )

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)',
        zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center',
        backdropFilter: 'blur(6px)'
      }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="fade-in" style={{
        background: 'var(--surface)', border: '1px solid var(--border2)',
        borderRadius: 14, width: 580, maxWidth: '95vw', maxHeight: '85vh',
        overflow: 'hidden', display: 'flex', flexDirection: 'column',
        boxShadow: '0 20px 60px rgba(0,0,0,0.8), 0 0 0 1px rgba(0,229,255,0.1)'
      }}>
        {/* Header */}
        <div style={{
          padding: '14px 20px', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: 'var(--surface2)'
        }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--accent)' }}>
              ✏️ Edit — {county.name}
            </div>
            <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>
              Changes are saved for this session
            </div>
          </div>
          <button onClick={onClose} style={{
            background: 'none', border: 'none', color: 'var(--muted)',
            fontSize: 20, cursor: 'pointer', lineHeight: 1
          }}>✕</button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent4)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            👑 Elected Officials
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 12px' }}>
            <InputField label="Governor Name" field="governor_name" half />
            <InputField label="Governor Party" field="governor_party" half />
            <InputField label="Senator Name" field="senator_name" half />
            <InputField label="Senator Party" field="senator_party" half />
            <InputField label="Women Rep Name" field="women_rep_name" half />
            <InputField label="Women Rep Party" field="women_rep_party" half />
          </div>

          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent4)', margin: '16px 0 12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            💰 Economy
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 12px' }}>
            <InputField label="GDP (KES Billions)" field="gdp" half />
            <InputField label="Dominant Party" field="dominant_party" half />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', fontSize: 10, color: 'var(--muted)', marginBottom: 4, fontFamily: "'Space Mono',monospace", textTransform: 'uppercase' }}>
              Economic Activities (comma separated)
            </label>
            <input value={form.econ_activities || ''} onChange={e => update('econ_activities', e.target.value)}
              style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 6, padding: '7px 10px', color: 'var(--text)', fontSize: 12, fontFamily: "'Sora',sans-serif", outline: 'none' }}
              onFocus={e => e.target.style.borderColor = 'var(--accent)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'}
            />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', fontSize: 10, color: 'var(--muted)', marginBottom: 4, fontFamily: "'Space Mono',monospace", textTransform: 'uppercase' }}>
              Main Crops (comma separated)
            </label>
            <input value={form.main_crops || ''} onChange={e => update('main_crops', e.target.value)}
              style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 6, padding: '7px 10px', color: 'var(--text)', fontSize: 12, fontFamily: "'Sora',sans-serif", outline: 'none' }}
              onFocus={e => e.target.style.borderColor = 'var(--accent)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'}
            />
          </div>

          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent4)', margin: '16px 0 12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            🗳️ Campaign & Infrastructure
          </div>
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', fontSize: 10, color: 'var(--muted)', marginBottom: 4, fontFamily: "'Space Mono',monospace", textTransform: 'uppercase' }}>
              Key Campaign Issues (comma separated)
            </label>
            <input value={form.key_issues || ''} onChange={e => update('key_issues', e.target.value)}
              style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 6, padding: '7px 10px', color: 'var(--text)', fontSize: 12, fontFamily: "'Sora',sans-serif", outline: 'none' }}
              onFocus={e => e.target.style.borderColor = 'var(--accent)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 12px' }}>
            <InputField label="Electricity Coverage %" field="electricity" half />
            <InputField label="Water Coverage %" field="water" half />
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding: '12px 20px', borderTop: '1px solid var(--border)',
          display: 'flex', gap: 8, justifyContent: 'flex-end', background: 'var(--surface2)'
        }}>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleSave}>💾 Save Changes</Button>
        </div>
      </div>
    </div>
  )
}
