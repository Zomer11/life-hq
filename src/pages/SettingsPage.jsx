import { useState, useRef } from 'react'
import {
  Plus,
  Trash2,
  Pencil,
  Download,
  Upload,
  AlertTriangle,
  Palette,
  Check,
  User,
  Sparkles,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { isSupabaseConfigured } from '../lib/supabase'
import { generateId } from '../utils/helpers'
import { AchievementsList } from '../components/achievements/Achievements'
import Modal from '../components/ui/Modal'

const PRESET_COLORS = [
  '#c9b896', '#c9879a', '#7cbf8a', '#a88bc4', '#d4b85a',
  '#ff6b00', '#ff1744', '#8888a0', '#00bcd4', '#e040fb',
]

function CategoryForm({ open, onClose, editCat = null }) {
  const { dispatch } = useApp()
  const isEditing = !!editCat

  const [name, setName] = useState(editCat?.name || '')
  const [color, setColor] = useState(editCat?.color || PRESET_COLORS[0])

  function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) return

    const category = {
      id: editCat?.id || generateId(),
      name: name.trim(),
      color,
      icon: 'Tag',
      isDefault: false,
    }

    dispatch({ type: isEditing ? 'EDIT_CATEGORY' : 'ADD_CATEGORY', payload: category })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={isEditing ? 'Edit Category' : 'New Category'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm text-text-secondary mb-1.5">Name</label>
          <input
            className="neon-input"
            placeholder="e.g., Gym, Gifts"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm text-text-secondary mb-1.5">Color</label>
          <div className="flex flex-wrap gap-2">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className="w-8 h-8 rounded-lg border-2 transition-all flex items-center justify-center"
                style={{
                  backgroundColor: c + '20',
                  borderColor: color === c ? c : 'transparent',
                }}
                onClick={() => setColor(c)}
              >
                {color === c && <Check size={14} style={{ color: c }} />}
              </button>
            ))}
          </div>
        </div>
        <button type="submit" className="neon-btn neon-btn-primary w-full justify-center py-2.5">
          <Plus size={16} /> {isEditing ? 'Save' : 'Create Category'}
        </button>
      </form>
    </Modal>
  )
}

export default function SettingsPage() {
  const { state, dispatch, importLocalData } = useApp()
  const { user } = useAuth()
  const [showAddCat, setShowAddCat] = useState(false)
  const [editCat, setEditCat] = useState(null)
  const [showClear, setShowClear] = useState(false)
  const fileInputRef = useRef()

  const [displayName, setDisplayName] = useState(state.profile.displayName)
  const [screenCap, setScreenCap] = useState(state.profile.screenCapMinutes)
  const [bedtime, setBedtime] = useState(state.profile.bedtimeTarget)

  function saveProfile() {
    dispatch({
      type: 'SET_PROFILE',
      payload: { displayName, screenCapMinutes: screenCap, bedtimeTarget: bedtime },
    })
  }

  function handleExport() {
    const json = JSON.stringify(state, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `life-hq-backup-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleImport(e) {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result)
        dispatch({ type: 'IMPORT_DATA', payload: data })
      } catch {
        alert('Invalid JSON file')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const hasLocalData = (() => {
    try {
      const stored = localStorage.getItem('money-tracker-data')
      if (!stored) return false
      const parsed = JSON.parse(stored)
      return (parsed.transactions?.length || 0) > 0
    } catch {
      return false
    }
  })()

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Settings</h1>
        <p className="text-sm text-text-muted mt-0.5">Account, RPG rules & data</p>
      </div>

      {isSupabaseConfigured && user && (
        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <User size={18} className="text-accent" />
            <h2 className="font-semibold text-text-primary">Account</h2>
          </div>
          <p className="text-sm text-text-secondary">{user.email}</p>
          {hasLocalData && state.transactions.length === 0 && (
            <button onClick={importLocalData} className="neon-btn neon-btn-primary mt-3 text-xs">
              <Upload size={14} /> Import local Money Tracker data
            </button>
          )}
        </div>
      )}

      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles size={18} className="text-accent" />
          <h2 className="font-semibold text-text-primary">Profile & RPG</h2>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-text-secondary mb-1">Display name</label>
            <input className="neon-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm text-text-secondary mb-1">Screen cap (minutes/day)</label>
            <input type="number" className="neon-input" value={screenCap} onChange={(e) => setScreenCap(Number(e.target.value))} />
          </div>
          <div>
            <label className="block text-sm text-text-secondary mb-1">Target bedtime</label>
            <input type="time" className="neon-input" value={bedtime} onChange={(e) => setBedtime(e.target.value)} />
          </div>
          <button onClick={saveProfile} className="neon-btn neon-btn-primary text-xs">Save profile</button>
        </div>
      </div>

      <AchievementsList />

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Palette size={18} className="text-accent" />
            <h2 className="font-semibold text-text-primary">Categories</h2>
          </div>
          <button onClick={() => setShowAddCat(true)} className="neon-btn neon-btn-primary text-xs">
            <Plus size={14} /> Add
          </button>
        </div>

        <div className="space-y-1.5">
          {state.categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-dark-card-hover transition-colors group"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: cat.color }} />
                <span className="text-sm text-text-primary">{cat.name}</span>
                {cat.isDefault && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-dark-surface text-text-muted">default</span>
                )}
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => setEditCat(cat)}
                  className="p-1.5 rounded-md hover:bg-dark-surface text-text-muted hover:text-accent transition-colors"
                >
                  <Pencil size={13} />
                </button>
                {!cat.isDefault && (
                  <button
                    onClick={() => dispatch({ type: 'DELETE_CATEGORY', payload: cat.id })}
                    className="p-1.5 rounded-md hover:bg-dark-surface text-text-muted hover:text-neon-red transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold text-text-primary mb-4">Data Management</h2>
        <div className="flex flex-wrap gap-3">
          <button onClick={handleExport} className="neon-btn neon-btn-primary">
            <Download size={16} /> Export Data
          </button>
          <button onClick={() => fileInputRef.current?.click()} className="neon-btn neon-btn-ghost">
            <Upload size={16} /> Import Data
          </button>
          <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
          <button onClick={() => setShowClear(true)} className="neon-btn neon-btn-danger">
            <Trash2 size={16} /> Clear All Data
          </button>
        </div>
      </div>

      <Modal open={showClear} onClose={() => setShowClear(false)} title="Clear All Data?">
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3 rounded-lg bg-neon-red/5 border border-neon-red/20">
            <AlertTriangle size={20} className="text-neon-red shrink-0 mt-0.5" />
            <p className="text-sm text-text-secondary">
              This will permanently delete all your data. This cannot be undone.
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowClear(false)} className="neon-btn neon-btn-ghost flex-1 justify-center">
              Cancel
            </button>
            <button
              onClick={() => {
                dispatch({ type: 'CLEAR_DATA' })
                setShowClear(false)
              }}
              className="neon-btn neon-btn-danger flex-1 justify-center"
            >
              <Trash2 size={16} /> Delete Everything
            </button>
          </div>
        </div>
      </Modal>

      <CategoryForm open={showAddCat} onClose={() => setShowAddCat(false)} />
      {editCat && (
        <CategoryForm open={!!editCat} onClose={() => setEditCat(null)} editCat={editCat} />
      )}
    </div>
  )
}
