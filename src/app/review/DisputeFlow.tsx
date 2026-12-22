'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Script from 'next/script'
import { useRouter } from 'next/navigation'
import { Button, Card, Plate, StepProgress } from '@/components/ui'
import { formatReportDate } from '@/lib/formatDate'
import {
  CATEGORY_LABELS,
  DISPUTE_REASON_LABELS,
  PLATFORM_LABELS,
  type DisputeReason,
  type Platform,
  type ReportCategory,
} from '@/lib/labels'
import { DISPUTE_DETAILS_MAX, REPORT_NOT_FOUND, validateProof } from '@/lib/schemas'
import { requestDisputeCode, submitDispute, verifyDisputeCode } from './actions'

export type PickerReport = { id: string; incident_date: string; platform: Platform; categories: ReportCategory[] }

type Step = 'report' | 'email' | 'details'

const STEP_META: Record<Step, { name: string; title: string }> = {
  report: { name: 'Report', title: 'Which report?' },
  email: { name: 'Email', title: 'Confirm your email' },
  details: { name: 'Reason', title: 'Tell us why' },
}

const field =
  'mt-1 block min-h-11 w-full border-[3px] border-line bg-surface px-3 py-2 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'
const labelCls = 'block text-sm font-bold text-ink'
const option =
  'flex min-h-11 cursor-pointer items-start gap-3 border-[3px] border-line bg-surface p-3 text-sm text-ink has-[:checked]:bg-soft has-[:checked]:shadow-hard has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink'
const radio = 'mt-0.5 size-5 shrink-0 accent-ink'
const h2 = 'text-2xl font-extrabold text-ink focus:outline-none'
const errorCls = 'text-sm font-semibold text-red-700 dark:text-red-300'

const GENERIC = "Couldn't send your dispute. Try again."

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: { sitekey: string }) => string
      reset: (id?: string) => void
      remove: (id: string) => void
      getResponse: (id?: string) => string | undefined
    }
  }
}

function reportLine(r: PickerReport): string {
  return `${PLATFORM_LABELS[r.platform]} · ${r.categories.map((c) => CATEGORY_LABELS[c]).join(', ')}`
}

export default function DisputeFlow({
  plate,
  reports,
  initialReportId,
  reportNotFound = false,
  siteKey,
}: {
  plate: string
  reports: PickerReport[]
  initialReportId: string
  /** The ?report= in the link isn't a public report on this plate; shown until the user picks one. */
  reportNotFound?: boolean
  siteKey: string
}) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const headings = useRef<Partial<Record<Step, HTMLHeadingElement | null>>>({})
  const doneRef = useRef<HTMLDivElement>(null)
  const codeRef = useRef<HTMLInputElement>(null)
  const widgetEl = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | null>(null)
  const mounted = useRef(false)

  // A report from the card skips the picker; the step list is fixed for the life of the flow.
  const [steps] = useState<Step[]>(() => (initialReportId ? ['email', 'details'] : ['report', 'email', 'details']))
  const [step, setStep] = useState<Step>(steps[0])
  const [reportId, setReportId] = useState(initialReportId)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [verified, setVerified] = useState(false)
  const [reason, setReason] = useState<DisputeReason | ''>('')
  const [details, setDetails] = useState('')
  const [hasProof, setHasProof] = useState(false)
  const [error, setError] = useState<{ message: string; field?: string }>()
  const [busy, setBusy] = useState<'' | 'send' | 'confirm' | 'submit'>('')
  const [done, setDone] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [turnstileReady, setTurnstileReady] = useState(false)
  const [codeFocus, setCodeFocus] = useState(0)

  const selected = reports.find((r) => r.id === reportId)

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    if (done) doneRef.current?.focus()
    else headings.current[step]?.focus()
  }, [step, done])

  // After each code is sent, move to the code field (it is shown in the same render).
  useEffect(() => {
    if (codeFocus > 0) codeRef.current?.focus()
  }, [codeFocus])

  // Render Turnstile once the email step is on screen (a hidden container can fail to render).
  const renderWidget = useCallback(() => {
    if (!window.turnstile || !widgetEl.current || widgetId.current !== null) return
    widgetId.current = window.turnstile.render(widgetEl.current, { sitekey: siteKey })
  }, [siteKey])

  useEffect(() => {
    if (step === 'email' && turnstileReady) renderWidget()
  }, [step, turnstileReady, renderWidget])

  useEffect(
    () => () => {
      if (widgetId.current !== null) window.turnstile?.remove(widgetId.current)
      widgetId.current = null
    },
    [],
  )

  const exitHref = `/plate/${plate}`

  function leave() {
    const dirty = !done && (email.trim() !== '' || hasProof || reason !== '' || details.trim() !== '')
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

  function goTo(next: Step) {
    setError(undefined)
    setStep(next)
  }

  function back() {
    const i = steps.indexOf(step)
    if (i > 0) goTo(steps[i - 1])
  }

  function pickNext() {
    if (!selected) {
      setError({ message: 'Choose the report you want to dispute', field: 'report' })
      return
    }
    // Keep the pick in the address bar (a reload keeps it) without a server round trip; this also
    // hides the tab bar, since the flow has started.
    window.history.replaceState(null, '', `/review?plate=${plate}&report=${selected.id}`)
    goTo('email')
  }

  function onEmailChange(value: string) {
    setEmail(value)
    // A new address needs its own code.
    if (codeSent || verified) {
      setCodeSent(false)
      setVerified(false)
      setCode('')
    }
  }

  async function sendCode() {
    if (busy) return
    setError(undefined)
    const token = widgetId.current !== null ? window.turnstile?.getResponse(widgetId.current) : undefined
    if (!token) {
      setError({ message: "Couldn't verify you're human. Wait a moment and try again.", field: 'email' })
      return
    }
    const fd = new FormData()
    fd.set('email', email)
    fd.set('cf-turnstile-response', token)
    setBusy('send')
    try {
      const res = await requestDisputeCode(fd)
      if (res.ok) {
        setCodeSent(true)
        setVerified(false)
        setCode('')
        setCodeFocus((n) => n + 1)
      } else {
        setError({ message: res.error, field: 'email' })
      }
    } catch {
      setError({ message: "Couldn't send the code. Try again.", field: 'email' })
    } finally {
      setBusy('')
      if (widgetId.current !== null) window.turnstile?.reset(widgetId.current)
    }
  }

  async function confirmCode() {
    if (busy || !codeSent) return
    setError(undefined)
    const fd = new FormData()
    fd.set('email', email)
    fd.set('code', code)
    setBusy('confirm')
    try {
      const res = await verifyDisputeCode(fd)
      if (res.ok) {
        setVerified(true)
        goTo('details')
      } else {
        setError({ message: res.error, field: 'code' })
      }
    } catch {
      setError({ message: GENERIC, field: 'code' })
    } finally {
      setBusy('')
    }
  }

  function proofFile(): File | null {
    const input = formRef.current?.elements.namedItem('proof')
    const file = input instanceof HTMLInputElement ? input.files?.[0] : undefined
    return file && file.size > 0 ? file : null
  }

  function onProofChange() {
    const file = proofFile()
    setHasProof(!!file)
    const msg = file ? validateProof(file) : null
    if (msg) setError({ message: msg, field: 'proof' })
    else if (error?.field === 'proof') setError(undefined)
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (step !== 'details' || !verified || busy) return
    setError(undefined)
    if (!reason) {
      setError({ message: 'Choose a reason', field: 'reason' })
      return
    }
    const file = proofFile()
    if (file) {
      // Refuse a wrong type or oversize photo here, before anything is uploaded.
      const msg = validateProof(file)
      if (msg) {
        setError({ message: msg, field: 'proof' })
        return
      }
    }
    const fd = new FormData()
    fd.set('email', email)
    fd.set('plate', plate)
    fd.set('report', reportId)
    fd.set('reason', reason)
    fd.set('details', details)
    if (file) fd.set('proof', file)
    setBusy('submit')
    try {
      const res = await submitDispute(fd)
      if (res.ok) {
        setDone(true)
      } else if (res.field === 'code') {
        // The confirmation lapsed (30 minutes) or was used: confirm again.
        setVerified(false)
        setCodeSent(false)
        setCode('')
        setStep('email')
        setError({ message: res.error, field: 'email' })
      } else {
        setError({ message: res.error, field: res.field })
      }
    } catch {
      setError({ message: GENERIC })
    } finally {
      setBusy('')
    }
  }

  // Enter never submits early: in the email or code field it runs that field's button, on a report
  // choice it moves on, on a reason it does nothing. Buttons and the file picker keep their own Enter.
  function onKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if (e.key !== 'Enter') return
    const t = e.target
    if (!(t instanceof HTMLInputElement) || t.type === 'file') return
    e.preventDefault()
    if (t.name === 'email') void sendCode()
    else if (t.name === 'code') void confirmCode()
    else if (t.name === 'report') pickNext()
  }

  const fieldError = (f: string) =>
    error?.field === f ? (
      <p role="alert" className={`mt-1 ${errorCls}`}>
        {error.message}
      </p>
    ) : null

  const heading = (s: Step) => (
    <h2 ref={(el) => { headings.current[s] = el }} tabIndex={-1} className={h2}>
      {STEP_META[s].title}
    </h2>
  )

  const index = steps.indexOf(step)
  const stepFields: Record<Step, string[]> = { report: ['report'], email: ['email', 'code'], details: ['reason', 'details', 'proof'] }

  return (
    <>
    {done && (
      <div className="space-y-5">
        <div ref={doneRef} tabIndex={-1} role="status" className="border-[3px] border-line bg-surface p-4 shadow-hard focus:outline-none">
          <p className="font-bold text-ink">
            Request received. While our moderation team reviews your submission (typically within 24 to 48 hours), the
            contested entry has been temporarily hidden from public search results.
          </p>
          <p className="mt-2 text-sm text-ink">We&apos;ll email you the outcome.</p>
        </div>
        <Button variant="primary" href={exitHref} className="w-full">
          Back to the plate
        </Button>
      </div>
    )}
    {/* Stays mounted after success (hidden) so the Turnstile widget is cleaned up with the component. */}
    <form ref={formRef} hidden={done} onSubmit={onSubmit} onKeyDown={onKeyDown} className="space-y-5" noValidate>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        strategy="afterInteractive"
        onReady={() => setTurnstileReady(true)}
      />

      {reportNotFound && !reportId && (
        <p role="alert" className={errorCls}>
          {REPORT_NOT_FOUND}
        </p>
      )}

      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <StepProgress step={index + 1} total={steps.length} name={STEP_META[step].name} />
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
          className="border-[3px] border-line bg-soft p-4"
        >
          <p id="discard-title" className="text-sm font-extrabold text-ink">
            Discard this dispute?
          </p>
          <p id="discard-desc" className="mt-1 text-sm text-muted">
            Nothing has been sent. What you entered will be lost.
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

      {step !== 'report' && selected && (
        <Card>
          <p className="font-mono text-xs font-bold uppercase tracking-wide text-muted">Disputing</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink">
            <Plate value={plate} size="sm" />
            <span className="font-mono font-bold">{formatReportDate(selected.incident_date, selected.categories)}</span>
          </p>
          <p className="mt-1 text-sm text-ink">{reportLine(selected)}</p>
        </Card>
      )}

      {steps.includes('report') && (
        <section hidden={step !== 'report'} className="space-y-4">
          {heading('report')}
          <fieldset>
            <legend className="flex flex-wrap items-center gap-2 text-sm text-ink">
              <span>Reports on</span> <Plate value={plate} size="sm" />
              <span>· newest first</span>
            </legend>
            <div className="mt-2 space-y-2">
              {reports.map((r) => (
                <label key={r.id} className={option}>
                  <input
                    type="radio"
                    name="report"
                    value={r.id}
                    checked={reportId === r.id}
                    onChange={() => {
                      setReportId(r.id)
                      if (error?.field === 'report') setError(undefined)
                    }}
                    className={radio}
                  />
                  <span>
                    <span className="font-mono font-bold">{formatReportDate(r.incident_date, r.categories)}</span>
                    {' · '}
                    {reportLine(r)}
                  </span>
                </label>
              ))}
            </div>
            {fieldError('report')}
          </fieldset>
        </section>
      )}

      <section hidden={step !== 'email'} className="space-y-4">
        {heading('email')}
        <p className="text-sm text-muted">
          No account needed. We&apos;ll email you a 6-digit code to confirm it&apos;s you.
        </p>
        <label className={labelCls}>
          Contact email
          <input
            name="email"
            type="email"
            aria-describedby="dispute-email-hint"
            autoComplete="email"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            className={field}
          />
        </label>
        <p id="dispute-email-hint" className="text-sm text-muted">
          Used solely to confirm this request and notify you of the review outcome. Never shown publicly.
        </p>
        {fieldError('email')}
        <div ref={widgetEl} className="min-h-[65px]" />
        <Button variant="primary" className="w-full" disabled={busy !== ''} onClick={() => void sendCode()}>
          {busy === 'send' ? 'Sending…' : codeSent ? 'Send a new code' : 'Send code'}
        </Button>
        <p role="status" className="text-sm font-semibold text-ink">
          {codeSent ? 'We sent a 6-digit code to your email. It works for 10 minutes.' : ''}
        </p>
        <div hidden={!codeSent} className="space-y-3">
          <label className={labelCls}>
            6-digit code
            <input
              ref={codeRef}
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              className={`${field} font-mono tracking-[0.3em]`}
            />
          </label>
          {fieldError('code')}
          <Button variant="primary" className="w-full" disabled={busy !== ''} onClick={() => void confirmCode()}>
            {busy === 'confirm' ? 'Checking…' : 'Confirm'}
          </Button>
        </div>
      </section>

      <section hidden={step !== 'details'} className="space-y-4">
        {heading('details')}
        <fieldset>
          <legend className={labelCls}>Reason for request (select one)</legend>
          <div className="mt-2 space-y-2">
            {(Object.keys(DISPUTE_REASON_LABELS) as DisputeReason[]).map((r) => (
              <label key={r} className={option}>
                <input
                  type="radio"
                  name="reason"
                  value={r}
                  checked={reason === r}
                  onChange={() => {
                    setReason(r)
                    if (error?.field === 'reason') setError(undefined)
                  }}
                  className={radio}
                />
                <span>{DISPUTE_REASON_LABELS[r]}</span>
              </label>
            ))}
          </div>
          {fieldError('reason')}
        </fieldset>

        <div>
          <label htmlFor="dispute-details" className={labelCls}>
            Supporting details / reference (optional)
          </label>
          <p id="dispute-details-hint" className="mt-1 text-sm text-muted">
            Share a platform clearance reference, Deed of Sale date, or brief explanation. Do not upload sensitive
            government IDs unless necessary.
          </p>
          <textarea
            id="dispute-details"
            name="details"
            rows={4}
            maxLength={DISPUTE_DETAILS_MAX}
            aria-describedby="dispute-details-hint"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className={field}
          />
          <p className="mt-1 text-right text-xs text-muted">
            {details.length} / {DISPUTE_DETAILS_MAX}
          </p>
          {fieldError('details')}
        </div>

        <div className="border-[3px] border-dashed border-line bg-surface p-4">
          <label htmlFor="dispute-proof" className={labelCls}>
            Proof photo (optional)
          </label>
          <p id="dispute-proof-hint" className="mt-1 text-sm font-semibold text-ink">
            Cover any ID numbers before uploading. We don&apos;t need them.
          </p>
          <input
            id="dispute-proof"
            name="proof"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-describedby="dispute-proof-hint dispute-proof-note"
            onChange={onProofChange}
            className="mt-2 block min-h-11 w-full min-w-0 text-sm text-ink file:mr-3 file:min-h-11 file:border-[3px] file:border-line file:bg-surface file:px-3 file:font-bold file:text-ink"
          />
          <p id="dispute-proof-note" className="mt-2 text-xs text-muted">
            One JPG, PNG or WebP · up to 5 MB · e.g. a &ldquo;case closed&rdquo; screen or a dated deed of sale. Only
            moderators see it.
          </p>
          {fieldError('proof')}
        </div>

        <p className="border-[3px] border-[#111111] bg-sign p-3 text-sm font-semibold text-plate-ink">
          This report will be hidden from lookup as soon as you submit, while we review it. The plate
          page will say only that a report is under review.
        </p>
        <p className="text-sm text-ink">
          By submitting you agree to the <a href="/terms" className="font-semibold underline" target="_blank" rel="noopener">Terms</a> and{' '}
          <a href="/privacy" className="font-semibold underline" target="_blank" rel="noopener">Privacy notice</a>.
        </p>
      </section>

      {error && !stepFields[step].includes(error.field ?? '') && (
        <p role="alert" className={errorCls}>
          {error.message}
        </p>
      )}

      <div className="flex gap-3">
        {index > 0 && (
          <Button variant="ghost" className="flex-1" onClick={back}>
            Back
          </Button>
        )}
        {step === 'report' && (
          <Button variant="primary" className="flex-1" onClick={pickNext}>
            Next
          </Button>
        )}
        {step === 'email' && verified && (
          <Button variant="primary" className="flex-1" onClick={() => goTo('details')}>
            Next
          </Button>
        )}
        {step === 'details' && verified && (
          <Button variant="report" type="submit" className="flex-1" disabled={busy !== ''}>
            {busy === 'submit' ? 'Sending…' : 'Submit Review Request'}
          </Button>
        )}
      </div>
    </form>
    </>
  )
}
