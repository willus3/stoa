/**
 * Single evening reflection entry — concept name, comment textarea, and remove button.
 * @param {{ concept: {slug: string, name: string}, comment: string, onCommentChange: (comment: string) => void, onRemove: () => void }} props
 * @returns {JSX.Element}
 */
export default function EveningConceptEntry({ concept, comment, onCommentChange, onRemove }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-stone-900">{concept.name}</h3>
        <button
          onClick={onRemove}
          aria-label={`Remove ${concept.name}`}
          className="shrink-0 text-stone-400 hover:text-red-500 transition-colors text-xl leading-none"
        >
          ×
        </button>
      </div>
      <textarea
        value={comment}
        onChange={e => onCommentChange(e.target.value)}
        placeholder="What happened with this concept today?"
        rows={3}
        className="mt-3 w-full resize-none rounded-lg border border-stone-200 px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
      />
    </div>
  )
}
