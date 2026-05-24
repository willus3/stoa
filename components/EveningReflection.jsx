'use client'

import { useState, useEffect, useRef } from 'react'
import { getConcepts } from '@/lib/concepts.js'
import { getTodayLog, saveEveningReflection } from '@/lib/dailyLog.js'
import EveningPrompt from '@/components/EveningPrompt.jsx'
import ErrorState from '@/components/ErrorState.jsx'

const EMPTY_REFLECTION = {
  wentWell: { text: '', concepts: [] },
  couldImprove: { text: '', concepts: [] },
}

/**
 * Evening reflection section for the home page.
 * Two prompts — what went well and what could be better — each with a textarea and concept tags.
 * Auto-saves with a 500 ms debounce.
 * @returns {JSX.Element}
 */
export default function EveningReflection() {
  const [status, setStatus] = useState('loading') // 'loading' | 'error' | 'ready'
  const [concepts, setConcepts] = useState([])
  const [reflection, setReflection] = useState(EMPTY_REFLECTION)
  const [errorMsg, setErrorMsg] = useState('')
  const [saveState, setSaveState] = useState('idle') // 'idle' | 'dirty' | 'saving' | 'saved' | 'error'
  const [saveError, setSaveError] = useState('')
  const userModified = useRef(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      const [logResult, conceptsResult] = await Promise.all([getTodayLog(), getConcepts()])
      if (cancelled) return
      if (!logResult.ok) { setErrorMsg(logResult.error); setStatus('error'); return }
      if (!conceptsResult.ok) { setErrorMsg(conceptsResult.error); setStatus('error'); return }
      setConcepts(conceptsResult.data)
      const loaded = logResult.data?.eveningReflection
      setReflection({
        wentWell: { text: '', concepts: [], ...loaded?.wentWell },
        couldImprove: { text: '', concepts: [], ...loaded?.couldImprove },
      })
      setStatus('ready')
    }
    load()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (status !== 'ready' || !userModified.current) return
    setSaveState('dirty')
    let cancelled = false
    const timer = setTimeout(async () => {
      setSaveState('saving')
      const result = await saveEveningReflection(reflection)
      if (cancelled) return
      if (!result.ok) {
        setSaveError(result.error)
        setSaveState('error')
      } else {
        setSaveError('')
        setSaveState('saved')
      }
    }, 500)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [reflection, status])

  /**
   * @param {'wentWell'|'couldImprove'} key
   * @param {string} text
   */
  function updateText(key, text) {
    userModified.current = true
    setReflection(prev => ({ ...prev, [key]: { ...prev[key], text } }))
  }

  /**
   * @param {'wentWell'|'couldImprove'} key
   * @param {string} slug
   */
  function addConcept(key, slug) {
    userModified.current = true
    setReflection(prev => ({ ...prev, [key]: { ...prev[key], concepts: [...prev[key].concepts, slug] } }))
  }

  /**
   * @param {'wentWell'|'couldImprove'} key
   * @param {string} slug
   */
  function removeConcept(key, slug) {
    userModified.current = true
    setReflection(prev => ({
      ...prev,
      [key]: { ...prev[key], concepts: prev[key].concepts.filter(s => s !== slug) },
    }))
  }

  return (
    <section>
      <div className="flex items-baseline justify-between">
        <h2 className="text-xl font-semibold text-stone-900">Evening</h2>
        {saveState === 'dirty' && <span className="text-xs text-stone-400">Unsaved…</span>}
        {saveState === 'saving' && <span className="text-xs text-stone-400">Saving…</span>}
        {saveState === 'saved' && <span className="text-sm text-green-700 font-medium">Saved ✓</span>}
      </div>

      <div className="mt-4">
        {status === 'loading' && (
          <div className="space-y-3">
            <div className="h-40 rounded-xl bg-stone-100 animate-pulse" />
            <div className="h-40 rounded-xl bg-stone-100 animate-pulse" />
          </div>
        )}

        {status === 'error' && <ErrorState message={errorMsg} />}

        {status === 'ready' && (
          <div className="space-y-4">
            {saveState === 'error' && <ErrorState message={saveError} />}
            <EveningPrompt
              question="What did you do well today?"
              text={reflection.wentWell.text}
              concepts={reflection.wentWell.concepts}
              allConcepts={concepts}
              onTextChange={text => updateText('wentWell', text)}
              onAddConcept={slug => addConcept('wentWell', slug)}
              onRemoveConcept={slug => removeConcept('wentWell', slug)}
            />
            <EveningPrompt
              question="What could you have done better?"
              text={reflection.couldImprove.text}
              concepts={reflection.couldImprove.concepts}
              allConcepts={concepts}
              onTextChange={text => updateText('couldImprove', text)}
              onAddConcept={slug => addConcept('couldImprove', slug)}
              onRemoveConcept={slug => removeConcept('couldImprove', slug)}
            />
          </div>
        )}
      </div>
    </section>
  )
}
