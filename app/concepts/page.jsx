import { getConcepts } from '@/lib/concepts.js'
import ConceptCard from '@/components/ConceptCard.jsx'
import ErrorState from '@/components/ErrorState.jsx'

export const metadata = {
  title: 'Stoic Concepts | Stoa',
  description: 'The core principles of Stoicism and how they connect to daily practice.',
}

export default async function ConceptsPage() {
  const result = await getConcepts()

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-stone-900">Stoic Concepts</h1>
      <p className="mt-2 text-stone-500">
        The principles that underpin daily Stoic practice — each one a lens for living well.
      </p>

      <div className="mt-8">
        {!result.ok ? (
          <ErrorState message={result.error} />
        ) : (
          <ul className="flex flex-col gap-4">
            {result.data.map(concept => (
              <li key={concept.id}>
                <ConceptCard concept={concept} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}
