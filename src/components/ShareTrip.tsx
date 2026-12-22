'use client'

import { useState } from 'react'
import { publicEnv } from '@/lib/env'
import { normalizePlate } from '@/lib/plate'
import { PLATFORM_LABELS, type Platform } from '@/lib/labels'
import { buildShareMessage } from '@/lib/share'
import { Button } from '@/components/ui'

const PLATFORMS = Object.keys(PLATFORM_LABELS) as Platform[]

function ShareTripForm() {
  const [plateInput, setPlateInput] = useState('')
  const [platform, setPlatform] = useState<Platform | ''>('')
  const [destination, setDestination] = useState('')
  const [error, setError] = useState<string>()
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setError("Couldn't copy the alert. Try again.")
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(undefined)
    setCopied(false)
    const plate = normalizePlate(plateInput)
    if (!plate) {
      setError('Enter a valid plate number')
      return
    }
    setBusy(true)
    try {
      let reportCount: number
      let underReview: number
      try {
        const res = await fetch(`/api/plate-count/${plate}`)
        if (!res.ok) throw new Error('count failed')
        ;({ reportCount, underReview } = (await res.json()) as { reportCount: number; underReview: number })
      } catch {
        setError("Couldn't check reports. Try again.")
        return
      }
      const text = buildShareMessage({
        plateDisplay: plateInput.trim().toUpperCase(),
        plate,
        platform: platform || undefined,
        destination: destination.trim() || undefined,
        reportCount,
        underReview,
        at: new Date(),
        siteUrl: publicEnv().siteUrl,
      })
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({ text })
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return
          await copy(text)
        }
      } else {
        await copy(text)
      }
    } finally {
      setBusy(false)
    }
  }

  const field = 'w-full border-[3px] border-line bg-surface text-ink px-3 py-3'

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="space-y-3 border-t-[3px] border-line p-4"
    >
      <div>
        <label htmlFor="share-plate" className="block text-sm font-medium text-ink">
          Plate of your ride
        </label>
        <input
          id="share-plate"
          value={plateInput}
          onChange={(e) => setPlateInput(e.target.value)}
          placeholder="ABC 1234"
          autoCapitalize="characters"
          autoComplete="off"
          aria-invalid={error === 'Enter a valid plate number' ? true : undefined}
          className={`${field} uppercase tracking-wider`}
        />
      </div>
      <div>
        <label htmlFor="share-app" className="block text-sm font-medium text-ink">
          App (optional)
        </label>
        <select
          id="share-app"
          value={platform}
          onChange={(e) => setPlatform(e.target.value as Platform | '')}
          className={field}
        >
          <option value="">Not sure</option>
          {PLATFORMS.map((p) => (
            <option key={p} value={p}>
              {PLATFORM_LABELS[p]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="share-destination" className="block text-sm font-medium text-ink">
          Destination (optional)
        </label>
        <input
          id="share-destination"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          maxLength={60}
          autoComplete="off"
          className={field}
        />
      </div>
      <Button type="submit" variant="primary" disabled={busy}>
        Share alert
      </Button>
      {error && (
        <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
      {copied && (
        <p role="status" className="text-sm text-ink">
          Copied. Paste it in Messenger or SMS.
        </p>
      )}
    </form>
  )
}

export default function ShareTrip() {
  return (
    <details className="group border-[3px] border-line bg-surface shadow-hard">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block font-black uppercase text-ink">Share my trip</span>
          <span className="block text-sm text-muted">
            Send your plate and destination to someone you trust before you ride.
          </span>
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-180"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 8l5 5 5-5" />
        </svg>
      </summary>
      <ShareTripForm />
    </details>
  )
}
