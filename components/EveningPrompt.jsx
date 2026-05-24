/**
 * One evening reflection prompt — question label, textarea, concept chips, and concept picker.
 * @param {{ question: string, text: string, concepts: string[], allConcepts: Array<{slug: string, name: string}>, onTextChange: (text: string) => void, onAddConcept: (slug: string) => void, onRemoveConcept: (slug: string) => void }} props
 * @returns {JSX.Element}
 */
export default function EveningPrompt({ question, text, concepts, allConcepts, onTextChange, onAddConcept, onRemoveConcept }) {
  const selectedSlugs = new Set(concepts)
  const available = allConcepts.filter(c => !selectedSlugs.has(c.slug))

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm space-y-3">
      <h3 className="text-base font-semibold text-stone-700">{question}</h3>
      <textarea
        value={text}
        onChange={e => onTextChange(e.target.value)}
        placeholder="Write your reflection…"
        rows={3}
        className="w-full resize-none rounded-lg border border-stone-200 px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
      />
      {concepts.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {concepts.map(slug => {
            const concept = allConcepts.find(c => c.slug === slug)
            if (!concept) return null
            return (
              <span key={slug} className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 text-sm text-stone-700">
                {concept.name}
                <button
                  type="button"
                  onClick={() => onRemoveConcept(slug)}
                  aria-label={`Remove ${concept.name}`}
                  className="text-stone-400 hover:text-red-500 transition-colors"
                >
                  ×
                </button>
              </span>
            )
          })}
        </div>
      )}
      {available.length > 0 && (
        <select
          value=""
          onChange={e => { if (e.target.value) onAddConcept(e.target.value) }}
          className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-500 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
        >
          <option value="" disabled>+ Tag a concept…</option>
          {available.map(c => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
      )}
    </div>
  )
}
