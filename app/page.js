import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6 text-center">
      <h1 className="text-4xl font-bold text-stone-900">Stoa</h1>
      <p className="mt-4 text-lg text-stone-500 max-w-md mx-auto leading-relaxed">
        A daily companion for building a Stoic practice — morning intention, daytime awareness, evening reflection.
      </p>
      <div className="mt-8">
        <Link
          href="/concepts"
          className="inline-block rounded-lg bg-stone-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-stone-700 transition-colors"
        >
          Browse Concepts
        </Link>
      </div>
    </main>
  )
}
