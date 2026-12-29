import React, { useEffect, useState } from 'react'
import { MessageCircle, CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react'
import { Modal } from '../ui/modal'
import {
  whatsappConfigService,
  type WhatsAppConfigView,
} from '../../services/whatsappConfigService'

const CATEGORIES = [
  { key: 'general', label: 'General' },
  { key: 'bgec', label: 'BGEC (Esports)' },
  { key: 'fitsoc', label: 'FitSoc (Fitness)' },
  { key: 'sports', label: 'Sports' },
  { key: 'events', label: 'Events' },
] as const

export interface WhatsAppSettingsModalProps {
  isOpen: boolean
  onClose: () => void
}

export const WhatsAppSettingsModal: React.FC<WhatsAppSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [config, setConfig] = useState<WhatsAppConfigView | null>(null)
  const [defaultDestination, setDefaultDestination] = useState('')
  const [phoneNumberId, setPhoneNumberId] = useState('')
  const [templateName, setTemplateName] = useState('')
  const [templateLang, setTemplateLang] = useState('en')
  const [categoryMap, setCategoryMap] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    let ignore = false
    setIsLoading(true)
    setError(null)
    setSavedMsg(null)

    whatsappConfigService
      .getConfig()
      .then((data) => {
        if (ignore) return
        setConfig(data)
        setDefaultDestination(data.default_destination ?? '')
        setPhoneNumberId(data.phone_number_id ?? '')
        setTemplateName(data.template_name ?? '')
        setTemplateLang(data.template_lang ?? 'en')
        setCategoryMap(data.category_destinations ?? {})
      })
      .catch((err) => {
        if (!ignore) {
          setError(err instanceof Error ? err.message : 'Failed to load WhatsApp settings')
        }
      })
      .finally(() => {
        if (!ignore) setIsLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [isOpen])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setError(null)
    setSavedMsg(null)
    try {
      const cleanedCategories: Record<string, string> = {}
      for (const [k, v] of Object.entries(categoryMap)) {
        if (v.trim()) cleanedCategories[k] = v.trim()
      }
      const updated = await whatsappConfigService.updateConfig({
        default_destination: defaultDestination.trim() || null,
        phone_number_id: phoneNumberId.trim() || null,
        template_name: templateName.trim() || null,
        template_lang: templateLang.trim() || 'en',
        category_destinations: cleanedCategories,
      })
      setConfig(updated)
      setSavedMsg('WhatsApp broadcast settings saved.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save WhatsApp settings')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-xl">
      <div className="p-6 space-y-5 overflow-y-auto max-h-[85vh]">
        <div className="flex items-start justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-emerald-500" />
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                WhatsApp Broadcast Settings
              </h2>
              <p className="text-xs text-muted-foreground">
                Coordinator+ configuration for Meta Cloud API announcement broadcasts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isLoading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading WhatsApp configuration…</span>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4 text-left">
            {config && (
              <div className="flex flex-wrap items-center gap-2 text-xs p-3 rounded-lg border border-border bg-muted/30">
                <span
                  className={`px-2 py-0.5 rounded font-semibold ${
                    config.configured
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {config.configured ? 'Ready to Broadcast' : 'Server Token or Phone ID Missing'}
                </span>
                <span className="text-muted-foreground">
                  Access token on server: <strong>{config.has_access_token ? 'Set' : 'Not set'}</strong>
                </span>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-lg border border-destructive/40 bg-destructive/10 text-xs text-destructive flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {savedMsg && (
              <div className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{savedMsg}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase text-foreground mb-1">
                Default Broadcast WhatsApp Number
              </label>
              <input
                type="text"
                value={defaultDestination}
                onChange={(e) => setDefaultDestination(e.target.value)}
                placeholder="e.g. +919876543210 (used when a category has no override)"
                className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-card text-foreground focus:outline-none focus:border-primary"
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Include country code (8–16 digits, optional leading +). Meta Cloud API sends to
                individual phone numbers.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase text-foreground mb-1">
                  Meta Phone Number ID (Optional Override)
                </label>
                <input
                  type="text"
                  value={phoneNumberId}
                  onChange={(e) => setPhoneNumberId(e.target.value)}
                  placeholder={config?.effective_phone_number_id || 'Uses VPS env default'}
                  className="w-full px-3 py-2 text-xs font-mono border border-border rounded-lg bg-card text-foreground focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-foreground mb-1">
                  Approved Meta Utility Template
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    placeholder={config?.effective_template_name || 'bgsc_announcement'}
                    className="flex-1 px-3 py-2 text-xs font-mono border border-border rounded-lg bg-card text-foreground focus:outline-none focus:border-primary"
                  />
                  <input
                    type="text"
                    value={templateLang}
                    onChange={(e) => setTemplateLang(e.target.value)}
                    placeholder="en"
                    className="w-16 px-2 py-2 text-xs font-mono border border-border rounded-lg bg-card text-foreground focus:outline-none focus:border-primary"
                  />
                </div>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Required outside Meta&apos;s 24h window. Body params: 1=title, 2=body, 3=author.
                </p>
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-3">
              <div className="text-xs font-bold uppercase text-muted-foreground">
                Per-Category Target Number Overrides (Optional)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CATEGORIES.map((cat) => (
                  <div key={cat.key}>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      {cat.label}
                    </label>
                    <input
                      type="text"
                      value={categoryMap[cat.key] ?? ''}
                      onChange={(e) =>
                        setCategoryMap((prev) => ({ ...prev, [cat.key]: e.target.value }))
                      }
                      placeholder="Falls back to default number"
                      className="w-full px-2.5 py-1.5 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:border-primary"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-border text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
              >
                {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Settings</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  )
}
