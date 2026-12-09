'use client'

import { useState } from 'react'
import { CATEGORY_LABELS, PLATFORM_LABELS, type Platform, type ReportCategory } from '@/lib/labels'
import { newEvidencePath, validateEvidence } from '@/lib/evidence'
import { parseReportForm } from '@/lib/schemas'
import { createBrowserSupabase } from '@/lib/supabase/client'
import { submitReport } from './actions'

const input = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2'

const UPLOAD_ERROR = "Couldn't upload the screenshot. Check your connection and try again."

export default function ReportForm({
  userId,
  defaultPlate,
  today,
}: {
  userId: string
  defaultPlate: string
  today: string
}) {
  const [summaryLen, setSummaryLen] = useState(0)
  const [error, setError] = useState<{ message: string; field?: string }>()
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(undefined)
    const fd = new FormData(e.currentTarget)
    // Check the fields before uploading so a typo doesn't cost a screenshot upload.
    const parsed = parseReportForm(fd)
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      setError({ message: issue.message, field: String(issue.path[0] ?? '') })
      return
    }
    const file = fd.get('evidence')
    fd.delete('evidence')
    if (!(file instanceof File) || file.size === 0) {
      setError({ message: 'Attach your booking screenshot', field: 'evidence' })
      return
    }
    const msg = validateEvidence(file)
    if (msg) {
      setError({ message: msg, field: 'evidence' })
      return
    }
    setBusy(true)
    try {
      // Upload straight to Storage so the Server Action body stays small.
      const path = newEvidencePath(userId, file.type)
      const { error: uploadError } = await createBrowserSupabase()
        .storage.from('evidence')
        .upload(path, file, { contentType: file.type, upsert: false })
      if (uploadError) {
        setError({ message: UPLOAD_ERROR, field: 'evidence' })
        return
      }
      fd.set('evidence_path', path)
      const res = await submitReport(fd)
      if (res.ok) setDone(true)
      else setError({ message: res.error, field: res.field })
    } catch {
      setError({ message: "Couldn't submit your report. Try again." })
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <p role="status" className="rounded-lg bg-green-50 p-4 text-green-900">
        Thanks. Your report is in review.
      </p>
    )
  }

  const fieldError = (f: string) =>
    error?.field === f ? (
      <p role="alert" className="mt-1 text-sm text-red-700">
        {error.message}
      </p>
    ) : null

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <label className="block text-sm font-medium">
        App
        <select name="platform" required defaultValue="" className={input}>
          <option value="" disabled>
            Choose the app
          </option>
          {(Object.keys(PLATFORM_LABELS) as Platform[]).map((p) => (
            <option key={p} value={p}>
              {PLATFORM_LABELS[p]}
            </option>
          ))}
        </select>
        {fieldError('platform')}
      </label>

      <label className="block text-sm font-medium">
        Plate number
        <input name="plate" required maxLength={12} defaultValue={defaultPlate} autoComplete="off" className={`${input} uppercase`} />
        {fieldError('plate')}
      </label>

      <div className="flex gap-3">
        <label className="block flex-1 text-sm font-medium">
          Date of ride
          <input name="incidentDate" type="date" required defaultValue={today} max={today} className={input} />
          {fieldError('incidentDate')}
        </label>
        <label className="block flex-1 text-sm font-medium">
          Time (optional)
          <input name="incidentTime" type="time" className={input} />
          {fieldError('incidentTime')}
        </label>
      </div>

      <fieldset>
        <legend className="text-sm font-medium">What happened?</legend>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {(Object.keys(CATEGORY_LABELS) as ReportCategory[]).map((c) => (
            <label key={c} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="categories" value={c} />
              {CATEGORY_LABELS[c]}
            </label>
          ))}
        </div>
        {fieldError('categories')}
      </fieldset>

      <label className="block text-sm font-medium">
        Area (optional)
        <input name="area" maxLength={80} className={input} />
        {fieldError('area')}
      </label>

      <label className="block text-sm font-medium">
        Summary
        <textarea
          name="summary"
          rows={4}
          maxLength={500}
          required
          onChange={(e) => setSummaryLen(e.target.value.length)}
          className={input}
        />
        <span className="mt-1 flex justify-between text-xs font-normal text-slate-600">
          <span>No names, phone numbers or addresses</span>
          <span>{summaryLen}/500</span>
        </span>
        {fieldError('summary')}
      </label>

      <label className="block text-sm font-medium">
        Booking screenshot
        <input name="evidence" type="file" accept="image/png,image/jpeg,image/webp,image/heic" className={input} />
        {fieldError('evidence')}
      </label>

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="attested" className="mt-1" />
        <span>I confirm this report is true and based on my own ride.</span>
      </label>
      {fieldError('attested')}

      {error && !error.field && (
        <p role="alert" className="text-sm text-red-700">
          {error.message}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-lg bg-amber-500 px-4 py-3 font-semibold text-slate-900 hover:bg-amber-400 disabled:opacity-60"
      >
        {busy ? 'Submitting…' : 'Submit report'}
      </button>
    </form>
  )
}
