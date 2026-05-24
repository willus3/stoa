import MorningRoutine from '@/components/MorningRoutine.jsx'
import DaytimeLog from '@/components/DaytimeLog.jsx'
import EveningReflection from '@/components/EveningReflection.jsx'

export const metadata = {
  title: 'Stoa',
  description: 'A daily Stoicism practice companion.',
}

export default function HomePage() {
  const dateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-stone-900">Today</h1>
      <p className="mt-1 text-sm text-stone-500">{dateLabel}</p>
      <div className="mt-8 space-y-10">
        <MorningRoutine />
        <DaytimeLog />
        <EveningReflection />
      </div>
    </main>
  )
}
