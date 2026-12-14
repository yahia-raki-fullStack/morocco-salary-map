import { useMemo, useRef, useState, type FormEvent } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { api, type Benchmark, type City, type Sector } from '../api'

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
  const root = useRef<HTMLElement>(null)
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const roles = useMemo(() => [...new Set(benchmarks.map((b) => b.role))].sort(), [benchmarks])

  useGSAP(
    () => {
      gsap.from('.form-field', {
        opacity: 0,
        y: 24,
        stagger: 0.06,
        duration: 0.6,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.share-form', start: 'top 80%' },
      })
    },
    { scope: root },
  )

  useGSAP(
    () => {
      if (status === 'done') gsap.from('.thanks', { scale: 0.9, opacity: 0, duration: 0.6, ease: 'back.out(2)' })
    },
    { scope: root, dependencies: [status] },
  )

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
    <section className="section share" id="share" ref={root}>
      <div className="section-head">
        <p className="kicker">05 · Your turn</p>
        <h2>
          Add your salary, <em>anonymously</em>.
        </h2>
        <p className="lede">
          No name, no email, no account. We store only what's in this form, and cities show a median only once there
          are enough answers.
        </p>
      </div>

      {status === 'done' ? (
        <div className="thanks">
          <p className="big-number">Thank you.</p>
          <p>{message}</p>
          <button className="btn ghost" onClick={() => setStatus('idle')}>
            Add another
          </button>
        </div>
      ) : (
        <form className="share-form" onSubmit={onSubmit}>
          <label className="form-field">
            <span>Job title</span>
            <input name="role" list="role-list" required minLength={2} maxLength={80} placeholder="e.g. Full-stack developer" />
            <datalist id="role-list">
              {roles.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </label>
          <label className="form-field">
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
          <label className="form-field">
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
          <label className="form-field">
            <span>Years of experience</span>
            <input name="experience_years" type="number" min={0} max={50} required placeholder="3" />
          </label>
          <label className="form-field">
            <span>Gross monthly salary (MAD)</span>
            <input name="monthly_gross" type="number" min={1000} max={500000} required placeholder="12000" />
          </label>
          {/* Honeypot: people never see this field, bots fill it in. */}
          <input name="website" className="hp" tabIndex={-1} autoComplete="off" aria-hidden />
          <div className="form-field form-actions">
            <button className="btn" disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending…' : 'Add my salary'}
            </button>
            {status === 'error' && <p className="error">{message}</p>}
          </div>
        </form>
      )}
    </section>
  )
}
