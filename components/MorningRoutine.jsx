'use client'

import { useState, useEffect } from 'react'
import { getConcepts, getConceptsBySlugs } from '@/lib/concepts.js'
import { getTodayLog, initTodayLog, completeMorning } from '@/lib/dailyLog.js'
import MorningConceptCard from '@/components/MorningConceptCard.jsx'
import ErrorState from '@/components/ErrorState.jsx'

/**
 * Morning routine section for the home page.
 * Loads or initialises today's two concepts, then lets the user acknowledge them.
 */
export default function MorningRoutine() {
  const [status, setStatus] = useState('loading') // 'loading' | 'error' | 'ready' | 'completed'
  const [concepts, setConcepts] = useState([])
  const [errorMsg, setErrorMsg] = useState('')
  const [completing, setCompleting] = useState(false)

  useEffect(() => {
    async function load() {
      const logResult = await getTodayLog()
      if (!logResult.ok) {
        setErrorMsg(logResult.error)
        setStatus('error')
        return
      }

      if (logResult.data?.morningConcepts) {
        // Return visit — fetch the stored pair by slug, preserve stored order
        const slugs = logResult.data.morningConcepts
        const conceptsResult = await getConceptsBySlugs(slugs)
        if (!conceptsResult.ok) {
          setErrorMsg(conceptsResult.error)
          setStatus('error')
          return
        }
        const ordered = slugs
          .map(slug => conceptsResult.data.find(c => c.slug === slug))
          .filter(Boolean)
        setConcepts(ordered)
        setStatus(logResult.data.morningCompletedAt ? 'completed' : 'ready')
      } else {
        // First visit today — pick 2 random concepts and persist them
        const allResult = await getConcepts()
        if (!allResult.ok) {
          setErrorMsg(allResult.error)
          setStatus('error')
          return
        }
        const shuffled = [...allResult.data].sort(() => Math.random() - 0.5)
        const selected = shuffled.slice(0, 2)
        const slugs = selected.map(c => c.slug)
        const initResult = await initTodayLog(slugs)
        if (!initResult.ok) {
          setErrorMsg(initResult.error)
          setStatus('error')
          return
        }
        setConcepts(selected)
        setStatus('ready')
      }
    }
    load()
  }, [])

  async function handleComplete() {
    setCompleting(true)
    const result = await completeMorning()
    if (!result.ok) {
      setErrorMsg(result.error)
      setStatus('error')
      return
    }
    setStatus('completed')
    setCompleting(false)
  }

  return (
    <section>
      <div className="flex items-baseline justify-between">
        <h2 className="text-xl font-semibold text-stone-900">Morning</h2>
        {status === 'completed' && (
          <span className="text-sm text-green-700 font-medium">Complete ✓</span>
        )}
      </div>

      <div className="mt-4">
        {status === 'loading' && (
          <div className="space-y-3">
            <div className="h-24 rounded-xl bg-stone-100 animate-pulse" />
            <div className="h-24 rounded-xl bg-stone-100 animate-pulse" />
          </div>
        )}

        {status === 'error' && <ErrorState message={errorMsg} />}

        {(status === 'ready' || status === 'completed') && (
          <div className="space-y-3">
            {concepts.map(concept => (
              <MorningConceptCard
                key={concept.slug}
                concept={concept}
                done={status === 'completed'}
              />
            ))}
          </div>
        )}
      </div>

      {status === 'ready' && (
        <div className="mt-5">
          <button
            onClick={handleComplete}
            disabled={completing}
            className="w-full rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-50 transition-colors"
          >
            {completing ? 'Saving…' : "I've read these"}
          </button>
        </div>
      )}
    </section>
  )
}
