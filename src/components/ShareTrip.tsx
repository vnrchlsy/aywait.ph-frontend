'use client'

import { useState } from 'react'
import { publicEnv } from '@/lib/env'
import { normalizePlate } from '@/lib/plate'
import { PLATFORM_LABELS, type Platform } from '@/lib/labels'
import { buildShareMessage } from '@/lib/share'

const PLATFORMS = Object.keys(PLATFORM_LABELS) as Platform[]

export default function ShareTrip() {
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
      try {
        const res = await fetch(`/api/plate-count/${plate}`)
        if (!res.ok) throw new Error('count failed')
        reportCount = (await res.json()).reportCount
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

  const field = 'w-full rounded-lg border border-slate-300 px-3 py-3'

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
    >
      <h2 className="text-lg font-semibold">Share my trip</h2>
      <p className="text-sm text-slate-600">
        Send your plate and destination to someone you trust before you ride.
      </p>
      <div>
        <label htmlFor="share-plate" className="block text-sm font-medium text-slate-700">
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
        <label htmlFor="share-app" className="block text-sm font-medium text-slate-700">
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
        <label htmlFor="share-destination" className="block text-sm font-medium text-slate-700">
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
      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-amber-500 px-4 py-3 font-semibold text-slate-900 hover:bg-amber-400 disabled:opacity-60"
      >
        Share alert
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {copied && (
        <p role="status" className="text-sm text-green-800">
          Copied. Paste it in Messenger or SMS.
        </p>
      )}
    </form>
  )
}
