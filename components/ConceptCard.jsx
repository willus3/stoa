import Link from 'next/link'

const loopColors = {
  morning: 'bg-amber-100 text-amber-800',
  daytime: 'bg-sky-100 text-sky-800',
  evening: 'bg-indigo-100 text-indigo-800',
  any: 'bg-stone-100 text-stone-700',
}

/**
 * Card displayed in the /concepts list for a single stoic concept.
 * @param {{ concept: { slug: string, name: string, summary: string, philosopher: string, dailyLoop: string } }} props
 */
export default function ConceptCard({ concept }) {
  const { slug, name, summary, philosopher, dailyLoop } = concept
  const badgeClass = loopColors[dailyLoop] ?? loopColors.any

  return (
    <Link href={`/concepts/${slug}`} className="block group">
      <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm transition hover:shadow-md hover:border-stone-300">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-stone-900 group-hover:text-amber-700 transition">
            {name}
          </h2>
          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeClass}`}>
            {dailyLoop}
          </span>
        </div>
        <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">{summary}</p>
        <p className="mt-3 text-xs text-stone-400">{philosopher}</p>
      </div>
    </Link>
  )
}
