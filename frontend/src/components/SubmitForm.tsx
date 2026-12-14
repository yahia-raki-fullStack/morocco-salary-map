import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import gsap from 'gsap'
import { api, SubmitError, type Benchmark, type City, type Sector } from '../api'
import { cityName, roleName, sectorName, useLang } from '../i18n'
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
  const { t, lang } = useLang()
  const tf = t.form
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  // A slow answer usually means the free-tier server is waking up; say so rather than look stuck.
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (status !== 'sending') return
    const timer = window.setTimeout(() => setSlow(true), 4000)
    return () => clearTimeout(timer)
  }, [status])
  const [message, setMessage] = useState('')
  const [saved, setSaved] = useState<{ slug: string; count: number; needed: number } | null>(null)
  const roles = useMemo(
    () => [...new Set(benchmarks.map((b) => roleName(b.role)))].sort((a, b) => a.localeCompare(b, lang)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [benchmarks, lang],
  )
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

  // Worded at render time, so switching language after saving rewords it too.
  const savedCity = saved && cities.find((c) => c.slug === saved.slug)
  const where = savedCity ? cityName(savedCity.slug, savedCity.name) : (saved?.slug ?? '')
  const savedMessage = !saved
    ? ''
    : saved.needed > saved.count
      ? tf.needsMore(where, saved.needed - saved.count)
      : tf.counted(where, saved.count)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setSlow(false)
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
      setSaved({ slug: String(f.get('city') ?? ''), count: res.count, needed: res.needed })
      setStatus('done')
      onSubmitted()
    } catch (err) {
      setMessage(
        err instanceof SubmitError ? (err.field === 'monthly_gross' ? tf.errPay : tf.errOther) : (err as Error).message,
      )
      setStatus('error')
    }
  }

  return (
    <section className="section share" id="share">
      <div className="section-head">
        <h2>{tf.title}</h2>
        <p className="lede">{tf.lede}</p>
      </div>

      {status === 'done' ? (
        <div className="thanks" role="status" tabIndex={-1} ref={thanks}>
          <p className="thanks-title">{tf.thanks}</p>
          <p>{savedMessage}</p>
          <button
            type="button"
            className="btn quiet"
            onClick={() => {
              returning.current = true
              setStatus('idle')
            }}
          >
            {tf.another}
          </button>
        </div>
      ) : (
        <form className="share-form" onSubmit={onSubmit}>
          <label className="field wide">
            <span>{tf.job}</span>
            <input ref={firstField} name="role" list="role-list" required minLength={2} maxLength={80} placeholder={tf.jobPlaceholder} />
            <datalist id="role-list">
              {roles.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </label>
          <label className="field">
            <span>{tf.sector}</span>
            <select name="sector" required defaultValue="">
              <option value="" disabled>
                {tf.chooseSector}
              </option>
              {sectors.map((s) => (
                <option key={s.key} value={s.key}>
                  {sectorName(s.key, s.name)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{tf.city}</span>
            <select name="city" required defaultValue="">
              <option value="" disabled>
                {tf.chooseCity}
              </option>
              {cities.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {cityName(c.slug, c.name)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{tf.years}</span>
            <input name="experience_years" type="number" inputMode="numeric" min={0} max={50} required placeholder="3" />
          </label>
          <label className="field">
            <span>{tf.pay}</span>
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
              {tf.payHint}
            </small>
          </label>
          {/* Honeypot: people never see this field, bots fill it in. */}
          <input name="website" className="hp" tabIndex={-1} autoComplete="off" aria-hidden />
          <div className="form-end">
            <button className="btn" disabled={status === 'sending'}>
              {status === 'sending' ? tf.sending : tf.submit}
            </button>
            {status === 'sending' && slow && (
              <p className="waking" role="status">
                {tf.waking}
              </p>
            )}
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
