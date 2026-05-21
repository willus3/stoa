import { getConceptBySlug, getConcepts } from '@/lib/concepts.js'
import ErrorState from '@/components/ErrorState.jsx'
import Link from 'next/link'

const loopDescriptions = {
  morning: 'Best practiced in the morning',
  daytime: 'Apply throughout the day',
  evening: 'Best reflected on in the evening',
  any: 'Applicable at any point in the day',
}

const loopColors = {
  morning: 'bg-amber-100 text-amber-800',
  daytime: 'bg-sky-100 text-sky-800',
  evening: 'bg-indigo-100 text-indigo-800',
  any: 'bg-stone-100 text-stone-700',
}

/**
 * Generate static params from seeded concept slugs.
 * Falls back to empty array if Firestore is unavailable at build time.
 */
export async function generateStaticParams() {
  const result = await getConcepts()
  if (!result.ok) return []
  return result.data.map(c => ({ slug: c.slug }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const result = await getConceptBySlug(slug)
  if (!result.ok) return { title: 'Concept | Stoa' }
  return {
    title: `${result.data.name} | Stoa`,
    description: result.data.summary,
  }
}

export default async function ConceptDetailPage({ params }) {
  const { slug } = await params
  const result = await getConceptBySlug(slug)

  if (!result.ok) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <Link href="/concepts" className="text-sm text-stone-400 hover:text-stone-600">
          ← All concepts
        </Link>
        <div className="mt-6">
          <ErrorState message={result.error} />
        </div>
      </main>
    )
  }

  const { name, summary, explanation, philosopher, dailyLoop, relatedPractices } = result.data
  const badgeClass = loopColors[dailyLoop] ?? loopColors.any
  const loopLabel = loopDescriptions[dailyLoop] ?? dailyLoop

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Link href="/concepts" className="text-sm text-stone-400 hover:text-stone-600">
        ← All concepts
      </Link>

      <div className="mt-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${badgeClass}`}>
            {loopLabel}
          </span>
        </div>

        <h1 className="mt-3 text-3xl font-bold text-stone-900">{name}</h1>
        <p className="mt-2 text-lg text-stone-500 leading-relaxed">{summary}</p>
        <p className="mt-1 text-sm text-stone-400">— {philosopher}</p>

        <div className="mt-8 space-y-4 text-stone-700 leading-relaxed">
          {explanation.split('\n\n').map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>

        {relatedPractices?.length > 0 && (
          <div className="mt-10 border-t border-stone-100 pt-6">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Related Practices
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {relatedPractices.map(practice => (
                <li
                  key={practice}
                  className="rounded-full border border-stone-200 px-3 py-1 text-sm text-stone-600"
                >
                  {practice}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </main>
  )
}
