/**
 * Inline error state shown when a data fetch fails.
 * @param {{ message: string }} props
 */
export default function ErrorState({ message }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
      <p className="font-medium">Something went wrong</p>
      <p className="mt-1 text-red-600">{message}</p>
    </div>
  )
}
