'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { normalizePlate } from '@/lib/plate'

export default function PlateSearch({
  initialError,
  defaultValue = '',
}: {
  initialError?: string
  defaultValue?: string
}) {
  const router = useRouter()
  const [value, setValue] = useState(defaultValue)
  const [error, setError] = useState<string | undefined>(initialError)

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const plate = normalizePlate(value)
    if (!plate) {
      setError('Enter a valid plate number')
      return
    }
    setError(undefined)
    router.push('/plate/' + plate)
  }

  return (
    <form onSubmit={onSubmit} className="space-y-2" noValidate>
      <label htmlFor="plate" className="block text-sm font-medium text-slate-700">
        Plate number
      </label>
      <div className="flex gap-2">
        <input
          id="plate"
          name="plate"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="ABC 1234"
          autoCapitalize="characters"
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'plate-error' : undefined}
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-3 text-lg uppercase tracking-wider"
        />
        <button
          type="submit"
          className="rounded-lg bg-amber-500 px-4 py-3 font-semibold text-slate-900 hover:bg-amber-400"
        >
          Search
        </button>
      </div>
      {error && (
        <p id="plate-error" role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </form>
  )
}
