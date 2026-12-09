import { validateEvidence } from '@/lib/evidence'
import { parseReportForm } from '@/lib/schemas'

export const REPORT_STEPS = [
  { name: 'The ride', title: 'Which ride?', fields: ['plate', 'platform', 'incidentDate', 'incidentTime', 'area'] },
  { name: 'What happened', title: 'What happened?', fields: ['categories', 'summary'] },
  { name: 'Proof', title: 'Add your booking screenshot', fields: ['evidence', 'attested'] },
] as const

export type StepIndex = 0 | 1 | 2
export type StepResult = { ok: true } | { ok: false; field: string; message: string }

/** Checks only the fields that belong to one step, using the same schema the server uses. */
export function validateReportStep(step: StepIndex, fd: FormData): StepResult {
  const fields: readonly string[] = REPORT_STEPS[step].fields
  if (step === 2) {
    const file = fd.get('evidence')
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, field: 'evidence', message: 'Attach your booking screenshot' }
    }
    const msg = validateEvidence(file)
    if (msg) return { ok: false, field: 'evidence', message: msg }
  }
  const parsed = parseReportForm(fd)
  if (!parsed.success) {
    // Report the issue that sits first on screen, not first in schema order.
    const rank = (i: { path: PropertyKey[] }) => fields.indexOf(String(i.path[0] ?? ''))
    const issue = parsed.error.issues
      .filter((i) => rank(i) >= 0)
      .sort((a, b) => rank(a) - rank(b))[0]
    if (issue) return { ok: false, field: String(issue.path[0]), message: issue.message }
  }
  return { ok: true }
}

/** The step that owns a field error; unknown fields land on the last step. */
export function stepForField(field: string | undefined): StepIndex {
  if (field) {
    const i = REPORT_STEPS.findIndex((s) => (s.fields as readonly string[]).includes(field))
    if (i >= 0) return i as StepIndex
  }
  return 2
}
