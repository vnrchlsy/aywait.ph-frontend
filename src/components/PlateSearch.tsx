'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { normalizePlate } from '@/lib/plate'
import { Button, PlateInput } from '@/components/ui'

const PLATE_ERROR = 'Enter a valid plate number, or the 15-digit number on a temporary plate'

export default function PlateSearch({
  invalid = false,
  defaultValue = '',
}: {
  /** The plate in the link isn't valid. */
  invalid?: boolean
  defaultValue?: string
}) {
  const router = useRouter()
  const [value, setValue] = useState(defaultValue)
  const [error, setError] = useState<string | undefined>(invalid ? PLATE_ERROR : undefined)

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const plate = normalizePlate(value)
    if (!plate) {
      setError(PLATE_ERROR)
      return
    }
    setError(undefined)
    router.push('/plate/' + plate)
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <label htmlFor="plate" className="sr-only">
        Plate number
      </label>
      <PlateInput
        id="plate"
        name="plate"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="ABC 1234"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'plate-error' : undefined}
      />
      {error && (
        <p id="plate-error" role="alert" className="text-sm font-semibold text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
      <Button type="submit" variant="primary" className="w-full">
        Check
      </Button>
    </form>
  )
}
