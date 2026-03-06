import React, { useState, useCallback, useEffect } from 'react'

// ─── Storage helpers (localStorage with fallback) ────────────────────────────
const STORAGE_KEY = 'kenya_geoadmin_groups_v1'

function loadGroups() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch { return {} }
}

function saveGroups(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)) } catch {}
}

// ─── Constants ───────────────────────────────────────────────────────────────
const GROUP_TYPES = [
  { key: 'chama', label: 'Chama / Self-help', emoji: '🤝', color: '#39ff14' },
  { key: 'youth', label: 'Youth Group', emoji: '🧑', color: '#00e5ff' },
  { key: 'women', label: 'Women Group', emoji: '👩', color: '#ff6b35' },
  { key: 'boda', label: 'Boda Boda Sacco', emoji: '🏍', color: '#c084fc' },
  { key: 'farmers', label: 'Farmers Co-op', emoji: '🌾', color: '#ffd700' },
  { key: 'traders', label: 'Traders Assoc.', emoji: '🛒', color: '#ff4757' },
  { key: 'church', label: 'Church/Mosque Group', emoji: '🕌', color: '#a8cfe0' },
  { key: 'political', label: 'Political Supporter', emoji: '🗳', color: '#00e5ff' },
  { key: 'clan', label: 'Clan / Community', emoji: '👨‍👩‍👧', color: '#39ff14' },
  { key: 'custom', label: 'Custom Group', emoji: '📋', color: '#e2f4ff' },
]

const GENDER_OPTIONS = ['Male', 'Female', 'Other']
const ID_TYPES = ['National ID', 'Passport', 'Driving Licence', 'Birth Cert']

const LEVEL_COLORS = {
  county:     { bg: 'rgba(0,229,255,.1)',    border: 'rgba(0,229,255,.35)',    text: '#00e5ff',  label: 'County' },
  sub_county: { bg: 'rgba(255,107,53,.1)',   border: 'rgba(255,107,53,.35)',   text: '#ff6b35',  label: 'Sub-County' },
  ward:       { bg: 'rgba(255,215,0,.1)',    border: 'rgba(255,215,0,.35)',    text: '#ffd700',  label: 'Ward' },
  location:   { bg: 'rgba(0,229,255,.08)',   border: 'rgba(0,229,255,.25)',    text: '#00e5ff',  label: 'Location' },
  sub_location:{ bg: 'rgba(57,255,20,.08)', border: 'rgba(57,255,20,.25)',    text: '#39ff14',  label: 'Sub-Location' },
  mji_kumi:   { bg: 'rgba(192,132,252,.1)', border: 'rgba(192,132,252,.35)', text: '#c084fc',  label: 'Mji Kumi' },
}

// ─── tiny helpers ─────────────────────────────────────────────────────────────
const uid = () => Math.random().toString(36).slice(2, 10)
const now = () => new Date().toISOString().split('T')[0]

function Badge({ level }) {
  const s = LEVEL_COLORS[level] || LEVEL_COLORS.location
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: 10,
      fontSize: 10, fontWeight: 700, marginBottom: 4,
      background: s.bg, border: `1px solid ${s.border}`, color: s.text
    }}>
      {s.label}
    </span>
  )
}

function Tag({ children, color = '#00e5ff' }) {
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: 10,
      fontSize: 10, fontWeight: 700, marginRight: 4, marginTop: 2,
      background: color + '18', border: `1px solid ${color}44`, color
    }}>{children}</span>
  )
}

// ─── MemberForm ───────────────────────────────────────────────────────────────
function MemberForm({ onAdd, onCancel }) {
  const [form, setForm] = useState({
    name: '', id_number: '', id_type: 'National ID', phone: '',
    gender: 'Male', age: '', role: 'Member', notes: ''
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const inp = {
    background: 'var(--surface2)', border: '1px solid var(--border)',
    borderRadius: 6, padding: '7px 10px', color: 'var(--text)',
    fontFamily: "'Sora',sans-serif", fontSize: 12, width: '100%', outline: 'none'
  }
  const lbl = { fontSize: 10, color: 'var(--text2)', marginBottom: 3, display: 'block', fontWeight: 600 }
  const row = { marginBottom: 10 }

  return (
    <div style={{ padding: '14px 16px', background: 'var(--surface3)', borderRadius: 10, border: '1px solid var(--border2)', marginBottom: 10 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', marginBottom: 12 }}>➕ Add Member</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div style={row}>
          <label style={lbl}>Full Name *</label>
          <input style={inp} value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Jane Wanjiku" />
        </div>
        <div style={row}>
          <label style={lbl}>Phone</label>
          <input style={inp} value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+254..." />
        </div>
        <div style={row}>
          <label style={lbl}>Gender</label>
          <select style={inp} value={form.gender} onChange={e => set('gender', e.target.value)}>
            {GENDER_OPTIONS.map(g => <option key={g}>{g}</option>)}
          </select>
        </div>
        <div style={row}>
          <label style={lbl}>Age</label>
          <input style={{ ...inp, type: 'number' }} value={form.age} onChange={e => set('age', e.target.value)} placeholder="e.g. 32" type="number" min="1" max="120" />
        </div>
        <div style={row}>
          <label style={lbl}>ID Type</label>
          <select style={inp} value={form.id_type} onChange={e => set('id_type', e.target.value)}>
            {ID_TYPES.map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div style={row}>
          <label style={lbl}>ID Number</label>
          <input style={inp} value={form.id_number} onChange={e => set('id_number', e.target.value)} placeholder="e.g. 12345678" />
        </div>
        <div style={row}>
          <label style={lbl}>Role in Group</label>
          <input style={inp} value={form.role} onChange={e => set('role', e.target.value)} placeholder="Member / Chair / Treasurer..." />
        </div>
        <div style={row}>
          <label style={lbl}>Notes</label>
          <input style={inp} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Optional notes..." />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
        <button
          onClick={() => { if (form.name.trim()) { onAdd({ ...form, id: uid(), joined: now() }); } }}
          disabled={!form.name.trim()}
          style={{
            flex: 1, padding: '8px', borderRadius: 7, border: 'none', cursor: form.name.trim() ? 'pointer' : 'not-allowed',
            background: form.name.trim() ? 'var(--accent2)' : 'var(--surface3)', color: form.name.trim() ? '#000' : 'var(--muted)',
            fontWeight: 700, fontSize: 12, fontFamily: "'Sora',sans-serif"
          }}>
          ✓ Add Member
        </button>
        <button onClick={onCancel} style={{
          padding: '8px 16px', borderRadius: 7, border: '1px solid var(--border)',
          background: 'transparent', color: 'var(--text2)', cursor: 'pointer', fontSize: 12, fontFamily: "'Sora',sans-serif"
        }}>Cancel</button>
      </div>
    </div>
  )
}

// ─── GroupForm ────────────────────────────────────────────────────────────────
function GroupForm({ locationContext, onSave, onCancel }) {
  const [form, setForm] = useState({
    name: '', type: 'chama', description: '', target_members: '', meeting_day: '', phone: ''
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const inp = {
    background: 'var(--surface2)', border: '1px solid var(--border)',
    borderRadius: 6, padding: '7px 10px', color: 'var(--text)',
    fontFamily: "'Sora',sans-serif", fontSize: 12, width: '100%', outline: 'none'
  }
  const lbl = { fontSize: 10, color: 'var(--text2)', marginBottom: 3, display: 'block', fontWeight: 600 }
  const typeInfo = GROUP_TYPES.find(t => t.key === form.type)

  return (
    <div style={{ padding: '14px 16px', background: 'var(--surface3)', borderRadius: 10, border: '1px solid var(--border2)', marginBottom: 12 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent)', marginBottom: 4 }}>🏗 Create New Group</div>
      <div style={{ fontSize: 10, color: 'var(--text2)', marginBottom: 12 }}>
        at: <strong style={{ color: 'var(--gold)' }}>{locationContext.name}</strong>
        <span style={{ marginLeft: 6 }}><Badge level={locationContext.level} /></span>
      </div>

      <div style={{ marginBottom: 10 }}>
        <label style={lbl}>Group Name *</label>
        <input style={inp} value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Umoja Self-Help Group" />
      </div>

      <div style={{ marginBottom: 10 }}>
        <label style={lbl}>Group Type</label>
        <select style={inp} value={form.type} onChange={e => set('type', e.target.value)}>
          {GROUP_TYPES.map(t => <option key={t.key} value={t.key}>{t.emoji} {t.label}</option>)}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
        <div>
          <label style={lbl}>Target Members</label>
          <input style={inp} value={form.target_members} onChange={e => set('target_members', e.target.value)} placeholder="e.g. 30" type="number" />
        </div>
        <div>
          <label style={lbl}>Meeting Day</label>
          <select style={inp} value={form.meeting_day} onChange={e => set('meeting_day', e.target.value)}>
            <option value="">Select day</option>
            {['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map(d => <option key={d}>{d}</option>)}
          </select>
        </div>
      </div>

      <div style={{ marginBottom: 10 }}>
        <label style={lbl}>Contact Phone</label>
        <input style={inp} value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+254..." />
      </div>

      <div style={{ marginBottom: 12 }}>
        <label style={lbl}>Description / Objectives</label>
        <textarea style={{ ...inp, minHeight: 60, resize: 'vertical' }}
          value={form.description} onChange={e => set('description', e.target.value)}
          placeholder="What is this group about? What are its goals?" />
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={() => { if (form.name.trim()) onSave({ ...form, id: uid(), created: now(), members: [], location: locationContext }) }}
          disabled={!form.name.trim()}
          style={{
            flex: 1, padding: '9px', borderRadius: 7, border: 'none',
            cursor: form.name.trim() ? 'pointer' : 'not-allowed',
            background: form.name.trim() ? (typeInfo?.color || 'var(--accent)') : 'var(--surface3)',
            color: form.name.trim() ? '#000' : 'var(--muted)',
            fontWeight: 700, fontSize: 12, fontFamily: "'Sora',sans-serif"
          }}>
          {typeInfo?.emoji} Create Group
        </button>
        <button onClick={onCancel} style={{
          padding: '9px 14px', borderRadius: 7, border: '1px solid var(--border)',
          background: 'transparent', color: 'var(--text2)', cursor: 'pointer', fontSize: 12, fontFamily: "'Sora',sans-serif"
        }}>Cancel</button>
      </div>
    </div>
  )
}

// ─── MemberRow ────────────────────────────────────────────────────────────────
function MemberRow({ member, onRemove }) {
  const genderColor = member.gender === 'Female' ? '#ff6b35' : member.gender === 'Male' ? '#00e5ff' : '#c084fc'
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10, padding: '7px 10px',
      borderBottom: '1px solid var(--border)', fontSize: 12
    }}>
      <div style={{
        width: 28, height: 28, borderRadius: '50%', background: genderColor + '22',
        border: `1px solid ${genderColor}44`, display: 'flex', alignItems: 'center',
        justifyContent: 'center', fontSize: 13, flexShrink: 0
      }}>
        {member.gender === 'Female' ? '👩' : member.gender === 'Male' ? '👨' : '🧑'}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, color: 'var(--text)' }}>{member.name}</div>
        <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 1 }}>
          {member.role} {member.age ? `· Age ${member.age}` : ''} {member.phone ? `· ${member.phone}` : ''}
        </div>
        {member.id_number && (
          <div style={{ fontSize: 9, color: 'var(--muted)', fontFamily: "'Space Mono',monospace", marginTop: 1 }}>
            {member.id_type}: {member.id_number}
          </div>
        )}
      </div>
      <button onClick={() => onRemove(member.id)} style={{
        background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: 14, padding: '2px 6px'
      }}>×</button>
    </div>
  )
}

// ─── GroupCard ────────────────────────────────────────────────────────────────
function GroupCard({ group, onOpen, onDelete }) {
  const typeInfo = GROUP_TYPES.find(t => t.key === group.type) || GROUP_TYPES[GROUP_TYPES.length - 1]
  const maleCount = group.members.filter(m => m.gender === 'Male').length
  const femaleCount = group.members.filter(m => m.gender === 'Female').length

  return (
    <div style={{
      background: 'var(--surface2)', border: `1px solid ${typeInfo.color}33`,
      borderRadius: 10, padding: '12px 14px', marginBottom: 8, cursor: 'pointer',
      transition: 'border-color 0.15s'
    }}
      onMouseEnter={e => e.currentTarget.style.borderColor = typeInfo.color + '66'}
      onMouseLeave={e => e.currentTarget.style.borderColor = typeInfo.color + '33'}
      onClick={() => onOpen(group)}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <span style={{ fontSize: 16 }}>{typeInfo.emoji}</span>
            <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text)' }}>{group.name}</span>
          </div>
          <Tag color={typeInfo.color}>{typeInfo.label}</Tag>
          <Tag color="var(--text2)">{group.location.level.replace('_',' ')}: {group.location.name}</Tag>
        </div>
        <button onClick={e => { e.stopPropagation(); onDelete(group.id) }} style={{
          background: 'transparent', border: 'none', color: 'var(--muted)', cursor: 'pointer',
          fontSize: 13, padding: '2px 6px', flexShrink: 0
        }}>🗑</button>
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 8, fontSize: 11, color: 'var(--text2)' }}>
        <span>👥 {group.members.length} members</span>
        {maleCount > 0 && <span>👨 {maleCount}</span>}
        {femaleCount > 0 && <span>👩 {femaleCount}</span>}
        {group.meeting_day && <span>📅 {group.meeting_day}s</span>}
        {group.phone && <span>📞 {group.phone}</span>}
      </div>
      {group.description && (
        <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 6, lineHeight: 1.4 }}>
          {group.description.slice(0, 120)}{group.description.length > 120 ? '…' : ''}
        </div>
      )}
    </div>
  )
}

// ─── GroupDetailView ──────────────────────────────────────────────────────────
function GroupDetailView({ group, allGroups, onBack, onUpdateGroup }) {
  const [showMemberForm, setShowMemberForm] = useState(false)
  const typeInfo = GROUP_TYPES.find(t => t.key === group.type) || GROUP_TYPES[GROUP_TYPES.length - 1]

  const addMember = (member) => {
    const updated = { ...group, members: [...group.members, member] }
    onUpdateGroup(updated)
    setShowMemberForm(false)
  }

  const removeMember = (memberId) => {
    const updated = { ...group, members: group.members.filter(m => m.id !== memberId) }
    onUpdateGroup(updated)
  }

  const exportCSV = () => {
    const headers = ['Name','Gender','Age','Phone','ID Type','ID Number','Role','Joined','Notes']
    const rows = group.members.map(m => [
      m.name, m.gender, m.age, m.phone, m.id_type, m.id_number, m.role, m.joined, m.notes
    ])
    const csv = [headers, ...rows].map(r => r.map(v => `"${(v||'').toString().replace(/"/g,'""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)
    a.download = `${group.name.replace(/\s+/g,'_')}_members.csv`
    a.click()
  }

  const totalM = group.members.filter(m => m.gender === 'Male').length
  const totalF = group.members.filter(m => m.gender === 'Female').length

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderBottom: '1px solid var(--border)' }}>
        <button onClick={onBack} style={{
          background: 'transparent', border: '1px solid var(--border)', borderRadius: 6,
          color: 'var(--accent)', cursor: 'pointer', padding: '4px 10px', fontSize: 11, fontFamily: "'Sora',sans-serif"
        }}>← Back</button>
        <div style={{ fontSize: 16, fontWeight: 800, flex: 1 }}>{typeInfo.emoji} {group.name}</div>
        <button onClick={exportCSV} title="Export CSV" style={{
          background: 'rgba(57,255,20,.1)', border: '1px solid rgba(57,255,20,.3)',
          borderRadius: 6, color: 'var(--accent2)', cursor: 'pointer', padding: '4px 10px', fontSize: 11, fontFamily: "'Sora',sans-serif"
        }}>⬇ CSV</button>
      </div>

      <div style={{ padding: '12px 16px' }}>
        <div style={{ marginBottom: 10 }}>
          <Badge level={group.location.level} />
          <span style={{ fontSize: 11, color: 'var(--text2)', marginLeft: 6 }}>{group.location.name}</span>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6, marginBottom: 12 }}>
          {[
            { label: 'Total Members', val: group.members.length, color: typeInfo.color },
            { label: 'Male', val: totalM, color: '#00e5ff' },
            { label: 'Female', val: totalF, color: '#ff6b35' },
          ].map(({ label, val, color }) => (
            <div key={label} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 10px' }}>
              <div style={{ fontSize: 18, fontWeight: 800, color, fontFamily: "'Space Mono',monospace" }}>{val}</div>
              <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 1 }}>{label}</div>
            </div>
          ))}
        </div>

        {group.description && (
          <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: '8px 12px', marginBottom: 12, fontSize: 12, color: 'var(--text2)', lineHeight: 1.5 }}>
            {group.description}
          </div>
        )}

        {group.meeting_day && (
          <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 10 }}>
            📅 Meets every <strong>{group.meeting_day}</strong>
            {group.phone && <> · 📞 <span style={{ color: 'var(--accent)', fontFamily: "'Space Mono',monospace" }}>{group.phone}</span></>}
          </div>
        )}

        {/* Add member */}
        {showMemberForm
          ? <MemberForm onAdd={addMember} onCancel={() => setShowMemberForm(false)} />
          : (
            <button onClick={() => setShowMemberForm(true)} style={{
              width: '100%', padding: '8px', borderRadius: 8, marginBottom: 12,
              border: `1px dashed ${typeInfo.color}66`, background: typeInfo.color + '0a',
              color: typeInfo.color, cursor: 'pointer', fontSize: 12, fontWeight: 700, fontFamily: "'Sora',sans-serif"
            }}>
              ➕ Add Member
            </button>
          )
        }

        {/* Members list */}
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text2)', marginBottom: 6 }}>
          MEMBERS ({group.members.length})
        </div>
        {group.members.length === 0 ? (
          <div style={{ color: 'var(--muted)', fontSize: 12, padding: '16px 0', textAlign: 'center' }}>
            No members yet. Add the first member above.
          </div>
        ) : (
          <div style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
            {group.members.map(m => (
              <MemberRow key={m.id} member={m} onRemove={removeMember} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Main GroupsPanel ─────────────────────────────────────────────────────────
export default function GroupsPanel({ locationContext }) {
  // locationContext: { level, code, name, county, sub_county, ward, location, sub_location }
  const [allGroups, setAllGroups] = useState(() => loadGroups())
  const [view, setView] = useState('list') // list | create | detail
  const [activeGroup, setActiveGroup] = useState(null)
  const [filterLevel, setFilterLevel] = useState('all')
  const [filterType, setFilterType] = useState('all')
  const [search, setSearch] = useState('')

  // Persist on change
  useEffect(() => { saveGroups(allGroups) }, [allGroups])

  const createGroup = (group) => {
    setAllGroups(prev => ({ ...prev, [group.id]: group }))
    setActiveGroup(group)
    setView('detail')
  }

  const updateGroup = (group) => {
    setAllGroups(prev => ({ ...prev, [group.id]: group }))
    setActiveGroup(group)
  }

  const deleteGroup = (id) => {
    if (!window.confirm('Delete this group and all its members?')) return
    setAllGroups(prev => { const n = { ...prev }; delete n[id]; return n })
  }

  const groups = Object.values(allGroups)

  // Filter groups relevant to current location context
  const relevant = groups.filter(g => {
    if (filterLevel !== 'all' && g.location.level !== filterLevel) return false
    if (filterType !== 'all' && g.type !== filterType) return false
    if (search && !g.name.toLowerCase().includes(search.toLowerCase())) return false
    // Show groups at or above current context level
    if (locationContext) {
      const hier = ['county','sub_county','ward','location','sub_location','mji_kumi']
      const ctxIdx = hier.indexOf(locationContext.level)
      const gIdx = hier.indexOf(g.location.level)
      if (gIdx < ctxIdx) return false // too high
      // Match parent codes
      if (locationContext.level === 'county' && g.location.county !== locationContext.code) return false
      if (['sub_county','ward','location','sub_location','mji_kumi'].includes(locationContext.level)) {
        if (g.location.county && locationContext.county && g.location.county !== locationContext.county) return false
      }
    }
    return true
  })

  const totalMembers = relevant.reduce((s, g) => s + g.members.length, 0)

  if (view === 'detail' && activeGroup) {
    return (
      <GroupDetailView
        group={activeGroup}
        allGroups={allGroups}
        onBack={() => setView('list')}
        onUpdateGroup={updateGroup}
      />
    )
  }

  if (view === 'create') {
    return (
      <div style={{ padding: '12px 16px' }}>
        <GroupForm
          locationContext={locationContext || { name: 'Kenya (National)', level: 'county', code: 'ALL' }}
          onSave={createGroup}
          onCancel={() => setView('list')}
        />
      </div>
    )
  }

  // List view
  return (
    <div className="fade-in">
      {/* Header */}
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text)' }}>🤝 Groups & Members</div>
            {locationContext && (
              <div style={{ fontSize: 10, color: 'var(--text2)', marginTop: 2 }}>
                <Badge level={locationContext.level} /> {locationContext.name}
              </div>
            )}
          </div>
          <button onClick={() => setView('create')} style={{
            padding: '7px 14px', borderRadius: 8, border: 'none',
            background: 'var(--accent)', color: 'var(--bg)', fontWeight: 700,
            fontSize: 12, cursor: 'pointer', fontFamily: "'Sora',sans-serif"
          }}>+ New Group</button>
        </div>

        {/* Summary stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6, marginBottom: 10 }}>
          {[
            { label: 'Groups', val: relevant.length, color: 'var(--accent)' },
            { label: 'Members', val: totalMembers, color: 'var(--accent2)' },
            { label: 'Female', val: relevant.reduce((s,g)=>s+g.members.filter(m=>m.gender==='Female').length,0), color: '#ff6b35' },
          ].map(({ label, val, color }) => (
            <div key={label} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 7, padding: '6px 10px' }}>
              <div style={{ fontSize: 16, fontWeight: 800, color, fontFamily: "'Space Mono',monospace" }}>{val}</div>
              <div style={{ fontSize: 9, color: 'var(--muted)', marginTop: 1 }}>{label}</div>
            </div>
          ))}
        </div>

        {/* Search + filter */}
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="🔍 Search groups..."
          style={{
            width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)',
            borderRadius: 7, padding: '7px 10px', color: 'var(--text)',
            fontFamily: "'Sora',sans-serif", fontSize: 12, outline: 'none', marginBottom: 6
          }}
        />
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          <select
            value={filterType} onChange={e => setFilterType(e.target.value)}
            style={{
              background: 'var(--surface2)', border: '1px solid var(--border)',
              borderRadius: 6, padding: '4px 8px', color: 'var(--text2)', fontSize: 10,
              fontFamily: "'Sora',sans-serif", cursor: 'pointer'
            }}>
            <option value="all">All Types</option>
            {GROUP_TYPES.map(t => <option key={t.key} value={t.key}>{t.emoji} {t.label}</option>)}
          </select>
          <select
            value={filterLevel} onChange={e => setFilterLevel(e.target.value)}
            style={{
              background: 'var(--surface2)', border: '1px solid var(--border)',
              borderRadius: 6, padding: '4px 8px', color: 'var(--text2)', fontSize: 10,
              fontFamily: "'Sora',sans-serif", cursor: 'pointer'
            }}>
            <option value="all">All Levels</option>
            {Object.entries(LEVEL_COLORS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
      </div>

      {/* Groups list */}
      <div style={{ padding: '10px 16px', overflowY: 'auto' }}>
        {relevant.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>🤝</div>
            <div style={{ color: 'var(--text2)', fontSize: 13, marginBottom: 8 }}>No groups yet</div>
            <div style={{ color: 'var(--muted)', fontSize: 11, marginBottom: 16, lineHeight: 1.5 }}>
              Create groups at any administrative level — from county to mji kumi. Add members with ID numbers, phone contacts, and roles.
            </div>
            <button onClick={() => setView('create')} style={{
              padding: '9px 20px', borderRadius: 8, border: 'none',
              background: 'var(--accent)', color: 'var(--bg)', fontWeight: 700,
              fontSize: 12, cursor: 'pointer', fontFamily: "'Sora',sans-serif"
            }}>Create First Group</button>
          </div>
        ) : (
          relevant.map(g => (
            <GroupCard key={g.id} group={g} onOpen={g => { setActiveGroup(g); setView('detail') }} onDelete={deleteGroup} />
          ))
        )}
      </div>
    </div>
  )
}
