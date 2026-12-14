import type { Source } from '../api'
import { sourceText, useLang } from '../i18n'

/** "Paylab, gross pay" as a link to the source. Unverified sources say so in words, not only in colour. */
export default function SourceTag({ source, short = false }: { source?: Source; short?: boolean }) {
  const { t } = useLang()
  if (!source) return null
  const text = sourceText(source)
  const name = text.publisher.split(' (')[0]
  const basis = t.basis[source.basis]
  return (
    <a
      className={`source-tag trust-${source.reliability}`}
      href={source.url}
      target="_blank"
      rel="noreferrer"
      title={`${text.name}: ${basis}, ${t.trust[source.reliability]}`}
    >
      {short ? name : `${name}, ${basis}`}
      {source.reliability === 'low' && <span className="unverified"> {t.unverified}</span>}
    </a>
  )
}
