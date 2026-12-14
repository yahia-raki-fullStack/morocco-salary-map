import type { Source } from '../api'
import { sourceText, useLang } from '../i18n'

const DATE_LOCALE = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-MA' }

export default function Sources({ sources }: { sources: Source[] }) {
  const { t, lang } = useLang()
  return (
    <section className="section" id="sources">
      <div className="section-head">
        <h2>{t.sources.title}</h2>
        <p className="lede">{t.sources.lede}</p>
      </div>
      <div className="table-wrap">
        <table className="sources">
          <thead>
            <tr>
              <th scope="col">{t.sources.colSource}</th>
              <th scope="col">{t.sources.colMeasures}</th>
              <th scope="col">{t.sources.colTrust}</th>
              <th scope="col">{t.sources.colNotes}</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((s) => {
              const text = sourceText(s)
              return (
                <tr key={s.key} className={`trust-${s.reliability}`}>
                  <th scope="row">
                    <a href={s.url} target="_blank" rel="noreferrer">
                      {text.name}
                    </a>
                    <span>
                      {text.publisher}
                      {s.published_on
                        ? `${lang === 'ar' ? '، ' : ', '}${new Date(s.published_on).toLocaleDateString(DATE_LOCALE[lang], { month: 'long', year: 'numeric' })}`
                        : ''}
                    </span>
                  </th>
                  <td>{t.basis[s.basis]}</td>
                  <td>
                    <span className="trust">{t.trust[s.reliability]}</span>
                  </td>
                  <td className="note">{text.note}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
