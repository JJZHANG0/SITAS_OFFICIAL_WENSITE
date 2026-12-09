import { contactMailto } from '../../lib/contact'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { interestOptions, type PartnershipCopy } from '../../i18n/partnership'

const endpoint = import.meta.env.VITE_PARTNERSHIP_FORM_ENDPOINT?.trim()
const fields = [
  { name: 'name', autocomplete: 'name', required: true },
  { name: 'organization', autocomplete: 'organization', required: false },
  { name: 'email', autocomplete: 'email', required: true },
  { name: 'jobTitle', autocomplete: 'organization-title', required: false },
  { name: 'country', autocomplete: 'country-name', required: false },
] as const

type Status = 'idle' | 'pending' | 'success' | 'error' | 'duplicate' | 'draftOpened'
type Props = {
  copy: PartnershipCopy
  interest: string
  onInterestChange: (interest: string) => void
}

export function PartnershipForm({ copy, interest, onInterestChange }: Props) {
  const [status, setStatus] = useState<Status>('idle')
  const request = useRef<AbortController | null>(null)
  const submitted = useRef(new Set<string>())
  useEffect(() => () => {
    const controller = request.current
    request.current = null
    controller?.abort()
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (request.current) return
    const form = event.currentTarget
    const formData = new FormData(form)
    const value = (key: string) => String(formData.get(key) ?? '').trim()
    for (const key of ['name', 'email', 'needs']) {
      if (value(key)) continue
      const field = form.elements.namedItem(key) as HTMLInputElement | HTMLTextAreaElement
      field.setCustomValidity(copy.required)
      field.reportValidity()
      return
    }
    const selectedInterest = interestOptions.findIndex((id) => id === value('interest'))
    const payload = {
      name: value('name'),
      organization: value('organization'),
      email: value('email'),
      jobTitle: value('jobTitle'),
      country: value('country'),
      interest: value('interest'),
      needs: value('needs'),
      consent: formData.has('consent'),
    }
    if (!endpoint) {
      const interestLabel = copy.ways[selectedInterest]?.[0] ?? copy.other
      const body = [
        ...fields.map(({ name }) => `${copy.fields[name]}: ${payload[name]}`),
        `${copy.fields.interest}: ${interestLabel}`,
        '',
        `${copy.fields.needs}:\n${payload.needs}`,
        '',
        copy.consent,
      ].join('\r\n')
      window.location.href = `${contactMailto}?subject=${encodeURIComponent(copy.emailSubject)}&body=${encodeURIComponent(body)}`
      setStatus('draftOpened')
      return
    }

    const fingerprint = JSON.stringify(payload)
    if (submitted.current.has(fingerprint)) {
      setStatus('duplicate')
      return
    }

    const controller = new AbortController()
    request.current = controller
    const timeout = window.setTimeout(() => controller.abort(), 15000)
    setStatus('pending')
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: fingerprint,
        signal: controller.signal,
      })
      const result = response.headers.get('content-type')?.includes('application/json')
        ? await response.json() : undefined
      const delivered = response.status === 204 || (result?.ok === true && !result.errors?.length)
      if (!response.ok || !delivered) {
        throw new Error('Partnership inquiry was rejected')
      }
      if (request.current === controller) {
        submitted.current.add(fingerprint)
        setStatus('success')
      }
    } catch {
      if (request.current === controller) setStatus('error')
    } finally {
      window.clearTimeout(timeout)
      if (request.current === controller) request.current = null
    }
  }

  return <form className="partner-form" onSubmit={submit} aria-busy={status === 'pending'}
    onInput={(event) => {
      const input = event.target
      if (input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) input.setCustomValidity('')
    }}>
    <fieldset disabled={status === 'pending'} className="partner-form__fields">
      {fields.map(({ name, autocomplete, required }) => <label key={name}>
        <span>{copy.fields[name]} {required && <b aria-hidden="true">*</b>}</span>
        <input name={name} type={name === 'email' ? 'email' : 'text'} autoComplete={autocomplete}
          required={required} maxLength={name === 'email' ? 254 : 160} />
      </label>)}
      <label>
        <span>{copy.fields.interest} <b aria-hidden="true">*</b></span>
        <select name="interest" required value={interest} onChange={(event) => onInterestChange(event.target.value)}>
          {interestOptions.map((option, index) => <option key={option} value={option}>{copy.ways[index]?.[0] ?? copy.other}</option>)}
        </select>
      </label>
      <label className="partner-form__wide">
        <span>{copy.fields.needs} <b aria-hidden="true">*</b></span>
        <textarea name="needs" rows={5} maxLength={1200} required aria-describedby="partner-needs-hint" />
        <span className="partner-form__hint" id="partner-needs-hint">{copy.needsHint}</span>
      </label>
      <label className="partner-form__consent partner-form__wide">
        <input type="checkbox" name="consent" required />
        <span>{copy.consent} <b aria-hidden="true">*</b></span>
      </label>
    </fieldset>
    <div className="partner-form__actions">
      <button className="partner-action partner-action--primary" type="submit" disabled={status === 'pending'}>
        {status === 'pending' ? copy.pending : endpoint ? copy.submit : copy.draft} <span aria-hidden="true">↗</span>
      </button>
      {!endpoint && <p className="partner-form__hint">{copy.draftHint}</p>}
    </div>
    <p role="status" aria-live="polite" className="partner-form__status" data-status={status}>
      {status !== 'idle' && status !== 'pending' && copy[status]}
    </p>
  </form>
}
