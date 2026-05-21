'use client'

import { useState, useEffect, useRef } from 'react'
import { getConcepts } from '@/lib/concepts.js'
import { getTodayLog, saveEveningEntries } from '@/lib/dailyLog.js'
import EveningConceptEntry from '@/components/EveningConceptEntry.jsx'
import ErrorState from '@/components/ErrorState.jsx'

/**
 * Evening reflection section for the home page.
 * Loads existing entries on mount, lets the user add/edit/remove concept entries,
 * and auto-saves to Firestore with a 500 ms debounce.
 * @returns {JSX.Element}
 */
export default function EveningReflection() {
  const [status, setStatus] = useState('loading') // 'loading' | 'error' | 'ready'
  const [concepts, setConcepts] = useState([])
  const [entries, setEntries] = useState([])       // [{ slug, comment }]
  const [errorMsg, setErrorMsg] = useState('')
  // 'idle' = not yet modified | 'dirty' = debounce pending | 'saving' = in flight | 'saved' | 'error'
  const [saveState, setSaveState] = useState('idle')
  const [saveError, setSaveError] = useState('')
  const userModified = useRef(false)               // true once user has made a change

  useEffect(() => {
    let cancelled = false
    async function load() {
      const [logResult, conceptsResult] = await Promise.all([getTodayLog(), getConcepts()])
      if (cancelled) return
      if (!logResult.ok) { setErrorMsg(logResult.error); setStatus('error'); return }
      if (!conceptsResult.ok) { setErrorMsg(conceptsResult.error); setStatus('error'); return }
      setConcepts(conceptsResult.data)
      setEntries(logResult.data?.eveningEntries ?? [])
      setStatus('ready')
    }
    load()
    return () => { cancelled = true }
  }, [])

  // Auto-save with 500 ms debounce. Cancels stale in-flight saves.
  useEffect(() => {
    if (status !== 'ready' || !userModified.current) return
    setSaveState('dirty')
    let cancelled = false
    const timer = setTimeout(async () => {
      setSaveState('saving')
      const result = await saveEveningEntries(entries)
      if (cancelled) return
      if (!result.ok) {
        setSaveError(result.error)
        setSaveState('error')
      } else {
        setSaveError('')
        setSaveState('saved')
      }
    }, 500)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [entries, status])

  /** @param {string} slug */
  function addEntry(slug) {
    userModified.current = true
    setEntries(prev => [...prev, { slug, comment: '' }])
  }

  /**
   * @param {number} index
   * @param {string} comment
   */
  function updateComment(index, comment) {
    userModified.current = true
    setEntries(prev => prev.map((e, i) => (i === index ? { ...e, comment } : e)))
  }

  /** @param {number} index */
  function removeEntry(index) {
    userModified.current = true
    setEntries(prev => prev.filter((_, i) => i !== index))
  }

  const selectedSlugs = new Set(entries.map(e => e.slug))
  const availableConcepts = concepts.filter(c => !selectedSlugs.has(c.slug))
  const hasEntries = entries.length > 0

  return (
    <section>
      <div className="flex items-baseline justify-between">
        <h2 className="text-xl font-semibold text-stone-900">Evening</h2>
        {saveState === 'dirty' && <span className="text-xs text-stone-400">Unsaved…</span>}
        {saveState === 'saving' && <span className="text-xs text-stone-400">Saving…</span>}
        {saveState === 'saved' && (
          <span className="text-sm text-green-700 font-medium">Saved ✓</span>
        )}
      </div>

      <div className="mt-4">
        {status === 'loading' && (
          <div className="h-24 rounded-xl bg-stone-100 animate-pulse" />
        )}

        {status === 'error' && <ErrorState message={errorMsg} />}

        {status === 'ready' && (
          <div className="space-y-3">
            {saveState === 'error' && <ErrorState message={saveError} />}

            {!hasEntries && (
              <p className="py-2 text-center text-sm text-stone-400">
                Which concepts came up today?
              </p>
            )}

            {entries.map((entry, i) => {
              const concept = concepts.find(c => c.slug === entry.slug)
              if (!concept) return null
              return (
                <EveningConceptEntry
                  key={entry.slug}
                  concept={concept}
                  comment={entry.comment}
                  onCommentChange={comment => updateComment(i, comment)}
                  onRemove={() => removeEntry(i)}
                />
              )
            })}

            {availableConcepts.length > 0 ? (
              <div className="pt-1">
                <select
                  value=""
                  onChange={e => { if (e.target.value) addEntry(e.target.value) }}
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-500 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
                >
                  <option value="" disabled>+ Add a concept that came up today…</option>
                  {availableConcepts.map(c => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>
            ) : hasEntries ? (
              <p className="pt-1 text-center text-xs text-stone-400">All concepts added</p>
            ) : null}
          </div>
        )}
      </div>
    </section>
  )
}
