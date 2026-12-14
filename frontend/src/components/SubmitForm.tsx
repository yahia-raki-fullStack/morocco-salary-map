import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import gsap from 'gsap'
import { api, type Benchmark, type City, type Sector } from '../api'
import { DUR, EASE } from '../motion'

export default function SubmitForm({
  sectors,
  cities,
  benchmarks,
  onSubmitted,
}: {
  sectors: Sector[]
  cities: City[]
  benchmarks: Benchmark[]
  onSubmitted: () => void
}) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const roles = useMemo(() => [...new Set(benchmarks.map((b) => b.role))].sort(), [benchmarks])
  const thanks = useRef<HTMLDivElement>(null)
  const firstField = useRef<HTMLInputElement>(null)
  const returning = useRef(false)

  // Keyboard and screen reader users land on the result of what they just did.
  useEffect(() => {
    if (status === 'done' && thanks.current) {
      thanks.current.focus()
      gsap.from(thanks.current, { opacity: 0, y: 14, duration: DUR.base, ease: EASE.enter })
    }
    if (status === 'idle' && returning.current) {
      returning.current = false
      firstField.current?.focus()
    }
  }, [status])

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setStatus('sending')
    try {
      const res = await api.submit({
        role: String(f.get('role') ?? ''),
        sector: String(f.get('sector') ?? ''),
        city: String(f.get('city') ?? ''),
        experience_years: Number(f.get('experience_years')),
        monthly_gross: Number(f.get('monthly_gross')),
        website: String(f.get('website') ?? ''),
      })
      setMessage(res.message)
      setStatus('done')
      onSubmitted()
    } catch (err) {
      setMessage((err as Error).message)
      setStatus('error')
    }
  }

  return (
    <section className="section share" id="share">
      <div className="section-head">
        <h2>Add your salary</h2>
        <p className="lede">
          No name, no email, no account. We keep only the five answers below, and a city shows a median only once 3
          people have answered, so no one’s pay can be picked out.
        </p>
      </div>

      {status === 'done' ? (
        <div className="thanks" role="status" tabIndex={-1} ref={thanks}>
          <p className="thanks-title">Salary added.</p>
          <p>{message}</p>
          <button
            type="button"
            className="btn quiet"
            onClick={() => {
              returning.current = true
              setStatus('idle')
            }}
          >
            Add another salary
          </button>
        </div>
      ) : (
        <form className="share-form" onSubmit={onSubmit}>
          <label className="field wide">
            <span>Job title</span>
            <input ref={firstField} name="role" list="role-list" required minLength={2} maxLength={80} placeholder="Full-stack developer" />
            <datalist id="role-list">
              {roles.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </label>
          <label className="field">
            <span>Sector</span>
            <select name="sector" required defaultValue="">
              <option value="" disabled>
                Choose a sector
              </option>
              {sectors.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>City</span>
            <select name="city" required defaultValue="">
              <option value="" disabled>
                Choose a city
              </option>
              {cities.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Years of experience</span>
            <input name="experience_years" type="number" inputMode="numeric" min={0} max={50} required placeholder="3" />
          </label>
          <label className="field">
            <span>Gross pay a month, in MAD</span>
            <input
              name="monthly_gross"
              type="number"
              inputMode="numeric"
              min={1000}
              max={500000}
              required
              placeholder="12000"
              aria-describedby="gross-hint"
            />
            <small id="gross-hint" className="field-hint">
              Before tax and social security, including regular bonuses.
            </small>
          </label>
          {/* Honeypot: people never see this field, bots fill it in. */}
          <input name="website" className="hp" tabIndex={-1} autoComplete="off" aria-hidden />
          <div className="form-end">
            <button className="btn" disabled={status === 'sending'}>
              {status === 'sending' ? 'Adding your salary…' : 'Add my salary'}
            </button>
            {status === 'error' && (
              <p className="error" role="alert">
                {message}
              </p>
            )}
          </div>
        </form>
      )}
    </section>
  )
}
