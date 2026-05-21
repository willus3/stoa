import Link from 'next/link'

/**
 * Morning routine concept card — shows name, summary, link, and optional done indicator.
 * @param {{ concept: { slug: string, name: string, summary: string }, done: boolean }} props
 */
export default function MorningConceptCard({ concept, done }) {
  const { slug, name, summary } = concept

  return (
    <div className="relative rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
      {done && (
        <span
          data-testid="done-indicator"
          aria-label="Completed"
          className="absolute top-4 right-4 flex h-6 w-6 items-center justify-center rounded-full bg-green-100 text-green-700 text-sm font-semibold"
        >
          ✓
        </span>
      )}
      <Link href={`/concepts/${slug}`} className="block group">
        <h3
          className={`text-lg font-semibold transition-colors ${
            done ? 'text-stone-400' : 'text-stone-900 group-hover:text-amber-700'
          }`}
        >
          {name}
        </h3>
        <p className="mt-1.5 text-sm text-stone-500 leading-relaxed">{summary}</p>
      </Link>
    </div>
  )
}
