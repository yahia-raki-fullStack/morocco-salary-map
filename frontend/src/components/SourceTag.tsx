import type { Source } from '../api'
import { basisLabel, trustLabel } from '../format'

/** "Paylab, gross pay" as a link to the source. Unverified sources say so in words, not only in colour. */
export default function SourceTag({ source, short = false }: { source?: Source; short?: boolean }) {
  if (!source) return null
  const name = source.publisher.split(' (')[0]
  return (
    <a
      className={`source-tag trust-${source.reliability}`}
      href={source.url}
      target="_blank"
      rel="noreferrer"
      title={`${source.name}: ${basisLabel[source.basis]}, ${trustLabel[source.reliability]}`}
    >
      {short ? name : `${name}, ${basisLabel[source.basis]}`}
      {source.reliability === 'low' && <span className="unverified"> (unverified)</span>}
    </a>
  )
}
