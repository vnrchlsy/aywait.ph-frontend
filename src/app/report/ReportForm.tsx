'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import SafetyHelp from '@/components/SafetyHelp'
import { Button, Card, PlateInput, StepProgress, Tag } from '@/components/ui'
import { CATEGORY_LABELS, PLATFORM_LABELS, type Platform, type ReportCategory } from '@/lib/labels'
import { formatDate } from '@/lib/formatDate'
import { EVIDENCE_READ_ERROR, newEvidencePath, stripImageMetadata, validateEvidence } from '@/lib/evidence'
import { normalizePlate } from '@/lib/plate'
import { REPORT_STEPS, stepForField, validateReportStep, type StepIndex } from '@/lib/reportSteps'
import { oldestReportableDate, parseReportForm } from '@/lib/schemas'
import { createBrowserSupabase } from '@/lib/supabase/client'
import { submitReport } from './actions'

const field =
  'mt-1 block min-h-11 w-full border-[3px] border-line bg-surface px-3 py-2 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'
const labelCls = 'block text-sm font-bold text-ink'
const choice =
  'inline-flex min-h-11 cursor-pointer items-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink'
const srOnly = 'sr-only'

const UPLOAD_ERROR = "Couldn't upload the screenshot. Check your connection and try again."

type Recap = { plate: string; platform: string; date: string; categories: string[]; summary: string }

export default function ReportForm({
  userId,
  defaultPlate,
  today,
}: {
  userId: string
  defaultPlate: string
  today: string
}) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const headings = useRef<(HTMLHeadingElement | null)[]>([])
  const mounted = useRef(false)
  const [step, setStep] = useState<StepIndex>(0)
  const [platform, setPlatform] = useState('')
  const [categories, setCategories] = useState<string[]>([])
  const [summaryLen, setSummaryLen] = useState(0)
  const [recap, setRecap] = useState<Recap>()
  const [error, setError] = useState<{ message: string; field?: string }>()
  const [busy, setBusy] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    headings.current[step]?.focus()
  }, [step])

  const exitHref = (() => {
    const p = normalizePlate(defaultPlate)
    return p ? `/plate/${p}` : '/'
  })()

  function leave() {
    const fd = new FormData(formRef.current ?? undefined)
    const file = fd.get('evidence')
    const summary = String(fd.get('summary') ?? '').trim()
    const dirty = summary !== '' || (file instanceof File && file.size > 0)
    if (dirty) {
      setConfirmLeave(true)
      return
    }
    router.push(exitHref)
  }

  function keepEditing() {
    setConfirmLeave(false)
    headings.current[step]?.focus()
  }

  function goTo(next: StepIndex) {
    if (next === 2 && formRef.current) {
      const fd = new FormData(formRef.current)
      setRecap({
        plate: String(fd.get('plate') ?? ''),
        platform: PLATFORM_LABELS[String(fd.get('platform')) as Platform] ?? '',
        date: String(fd.get('incidentDate') ?? ''),
        categories: fd.getAll('categories').map((c) => CATEGORY_LABELS[c as ReportCategory] ?? String(c)),
        summary: String(fd.get('summary') ?? ''),
      })
    }
    setStep(next)
  }

  function next() {
    if (!formRef.current || step >= 2) return
    setError(undefined)
    const res = validateReportStep(step, new FormData(formRef.current))
    if (!res.ok) {
      setError({ message: res.message, field: res.field })
      return
    }
    goTo((step + 1) as StepIndex)
  }

  function back() {
    setError(undefined)
    if (step > 0) goTo((step - 1) as StepIndex)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if (e.key !== 'Enter' || step >= 2) return
    const t = e.target as HTMLElement
    if (t instanceof HTMLTextAreaElement || t instanceof HTMLButtonElement || t instanceof HTMLAnchorElement) return
    e.preventDefault()
    next()
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(undefined)
    const fd = new FormData(e.currentTarget)
    // Check the fields before uploading so a typo doesn't cost a screenshot upload.
    const parsed = parseReportForm(fd)
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      const f = String(issue.path[0] ?? '')
      setError({ message: issue.message, field: f })
      goTo(stepForField(f))
      return
    }
    const file = fd.get('evidence')
    fd.delete('evidence')
    if (!(file instanceof File) || file.size === 0) {
      setError({ message: 'Attach your booking screenshot', field: 'evidence' })
      goTo(2)
      return
    }
    const msg = validateEvidence(file)
    if (msg) {
      setError({ message: msg, field: 'evidence' })
      goTo(2)
      return
    }
    setBusy(true)
    let sent = false
    try {
      // Upload straight to Storage so the Server Action body stays small.
      let image: Blob
      try {
        image = await stripImageMetadata(file)
      } catch {
        setError({ message: EVIDENCE_READ_ERROR, field: 'evidence' })
        return
      }
      const path = newEvidencePath(userId, image.type)
      const { error: uploadError } = await createBrowserSupabase()
        .storage.from('evidence')
        .upload(path, image, { contentType: image.type, upsert: false })
      if (uploadError) {
        setError({ message: UPLOAD_ERROR, field: 'evidence' })
        return
      }
      fd.set('evidence_path', path)
      const res = await submitReport(fd)
      if (res.ok) {
        sent = true
        router.replace(`/report/sent?plate=${normalizePlate(String(fd.get('plate') ?? '')) ?? ''}`)
      } else {
        setError({ message: res.error, field: res.field })
        goTo(stepForField(res.field))
      }
    } catch {
      setError({ message: "Couldn't submit your report. Try again." })
    } finally {
      if (!sent) setBusy(false)
    }
  }

  const fieldError = (f: string) =>
    error?.field === f ? (
      <p role="alert" className="mt-1 text-sm font-semibold text-red-700 dark:text-red-300">
        {error.message}
      </p>
    ) : null

  const meta = REPORT_STEPS[step]
  const h2 = 'text-2xl font-extrabold text-ink focus:outline-none'

  return (
    <form ref={formRef} onSubmit={onSubmit} onKeyDown={onKeyDown} className="space-y-5" noValidate>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <StepProgress step={step + 1} total={REPORT_STEPS.length} name={meta.name} />
        </div>
        <Button variant="ghost" aria-label="Close" className="!px-0 w-11 shrink-0" onClick={leave}>
          <span aria-hidden="true">✕</span>
        </Button>
      </div>

      {confirmLeave && (
        <div
          role="alertdialog"
          aria-labelledby="discard-title"
          aria-describedby="discard-desc"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              keepEditing()
            }
          }}
          className="border-[3px] border-line bg-soft p-4 shadow-hard"
        >
          <p id="discard-title" className="text-sm font-extrabold text-ink">
            Discard this report?
          </p>
          <p id="discard-desc" className="mt-1 text-sm text-muted">
            What you typed and any screenshot you picked will be lost.
          </p>
          <div className="mt-3 flex gap-3">
            <Button variant="primary" className="flex-1" autoFocus onClick={keepEditing}>
              Keep editing
            </Button>
            <Button variant="danger-quiet" className="flex-1" onClick={() => router.push(exitHref)}>
              Discard
            </Button>
          </div>
        </div>
      )}

      <section hidden={step !== 0} className="space-y-4">
        <h2 ref={(el) => { headings.current[0] = el }} tabIndex={-1} className={h2}>
          {REPORT_STEPS[0].title}
        </h2>
        <label className={labelCls}>
          Plate number
          <PlateInput
            name="plate"
            maxLength={20}
            defaultValue={defaultPlate}
            className="mt-1 text-[clamp(1.25rem,7vw,2rem)]"
          />
          {fieldError('plate')}
        </label>

        <fieldset>
          <legend className={labelCls}>App</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {(Object.keys(PLATFORM_LABELS) as Platform[]).map((p) => (
              <label key={p} className={choice}>
                <input
                  type="radio"
                  name="platform"
                  value={p}
                  checked={platform === p}
                  onChange={() => setPlatform(p)}
                  className={srOnly}
                />
                <Tag selected={platform === p}>{PLATFORM_LABELS[p]}</Tag>
              </label>
            ))}
          </div>
          {fieldError('platform')}
        </fieldset>

        <div className="flex gap-3">
          <label className={`${labelCls} min-w-0 flex-1`}>
            Date of the ride
            <input name="incidentDate" type="date" defaultValue={today} min={oldestReportableDate(today)} max={today} className={field} />
            {fieldError('incidentDate')}
          </label>
          <label className={`${labelCls} min-w-0 flex-1`}>
            Time (optional)
            <input name="incidentTime" type="time" className={field} />
            {fieldError('incidentTime')}
          </label>
        </div>

        <label className={labelCls}>
          Area (optional)
          <input name="area" maxLength={80} aria-describedby="private-hint" className={field} />
          {fieldError('area')}
        </label>
        <p id="private-hint" className="text-xs text-muted">
          Only moderators see the time and area. Harassment reports show only the month, not the date.
        </p>
      </section>

      <section hidden={step !== 1} className="space-y-4">
        <h2 ref={(el) => { headings.current[1] = el }} tabIndex={-1} className={h2}>
          {REPORT_STEPS[1].title}
        </h2>
        <fieldset>
          <legend className={labelCls}>Choose all that apply</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {(Object.keys(CATEGORY_LABELS) as ReportCategory[]).map((c) => (
              <label key={c} className={choice}>
                <input
                  type="checkbox"
                  name="categories"
                  value={c}
                  checked={categories.includes(c)}
                  onChange={(e) =>
                    setCategories((prev) => (e.target.checked ? [...prev, c] : prev.filter((x) => x !== c)))
                  }
                  className={srOnly}
                />
                <Tag selected={categories.includes(c)}>{CATEGORY_LABELS[c]}</Tag>
              </label>
            ))}
          </div>
          {fieldError('categories')}
        </fieldset>

        {categories.includes('harassment') && <SafetyHelp harassment />}

        <label className={labelCls}>
          Summary (optional)
          <textarea
            name="summary"
            rows={5}
            maxLength={500}
            onChange={(e) => setSummaryLen(e.target.value.length)}
            className={field}
          />
          <span className="mt-1 flex justify-between gap-2 text-xs font-normal text-muted">
            <span>You can skip this. It&apos;s public, so stick to what happened. No names, numbers, places or times.</span>
            <span>{summaryLen} / 500</span>
          </span>
          {fieldError('summary')}
        </label>
      </section>

      <section hidden={step !== 2} className="space-y-4">
        <h2 ref={(el) => { headings.current[2] = el }} tabIndex={-1} className={h2}>
          {REPORT_STEPS[2].title}
        </h2>
        <p id="evidence-redact" className="text-sm font-semibold text-ink">
          Cover names, phone numbers, faces and home addresses before you upload. Keep the plate number and booking
          details readable.
        </p>
        <label className="block cursor-pointer border-[3px] border-dashed border-line bg-surface p-4 text-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink">
          <span className="block text-sm font-bold text-ink">Booking screenshot</span>
          <input
            name="evidence"
            type="file"
            aria-describedby="evidence-redact"
            accept="image/png,image/jpeg,image/webp,image/heic"
            className="mt-2 block w-full min-w-0 text-sm text-ink"
          />
          <span className="mt-2 block text-xs text-muted">PNG, JPG, WEBP or HEIC · up to 5 MB</span>
          <span className="block text-xs text-muted">Only the moderator sees it. It&apos;s never shown publicly, and we delete it within 30 days after we decide on your report.</span>
        </label>
        {fieldError('evidence')}

        {recap && (
          <Card>
            <p className="text-xs font-bold uppercase tracking-wide text-muted">Your report</p>
            <p className="mt-1 text-sm font-bold text-ink">
              {recap.plate.toUpperCase()}
              {recap.platform && ` · ${recap.platform}`}
              {recap.date && ` · ${formatDate(recap.date)}`}
            </p>
            <p className="mt-1 text-sm text-ink">{recap.categories.join(', ')}</p>
            {recap.summary && <p className="mt-1 break-words text-sm text-muted">{recap.summary}</p>}
          </Card>
        )}

        <div>
          <label className="flex min-h-11 items-start gap-2 text-sm text-ink">
            <input type="checkbox" name="attested" className="mt-1 size-5 shrink-0 accent-ink" />
            <span>
              <strong>Passenger Attestation:</strong> I confirm that this submission is based on my genuine, personal
              trip experience and that the attached booking proof is real. The only changes I made to it were to cover
              personal names, phone numbers, faces, and home addresses. I understand that knowingly submitting
              false or malicious reports is prohibited and may subject me to legal liability. I agree to the{' '}
              <a href="/terms" className="font-semibold underline" target="_blank" rel="noopener">Terms of use</a>.
            </span>
          </label>
          {fieldError('attested')}
        </div>
      </section>

      {error && !error.field && (
        <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-300">
          {error.message}
        </p>
      )}

      <div className="flex gap-3">
        <Button variant="ghost" className="flex-1" onClick={step === 0 ? leave : back}>
          {step === 0 ? 'Cancel' : 'Back'}
        </Button>
        {/* The keys matter: without them React reuses one button, Next turns into a submit button while it is
            still being clicked, and the browser then sends the report. */}
        {step < 2 ? (
          <Button key="next" variant="primary" type="button" className="flex-1" onClick={next}>
            Next
          </Button>
        ) : (
          <Button key="send" variant="report" type="submit" className="flex-1" disabled={busy}>
            {busy ? 'Sending…' : 'Send report'}
          </Button>
        )}
      </div>
    </form>
  )
}
