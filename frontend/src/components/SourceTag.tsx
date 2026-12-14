import type { Source } from '../api'
import { basisLabel } from '../format'

export default function SourceTag({ source, compact = false }: { source?: Source; compact?: boolean }) {
  if (!source) return null
  return (
    <a
      className={`source-tag rel-${source.reliability}`}
      href={source.url}
      target="_blank"
      rel="noreferrer"
      title={`${source.name} · ${basisLabel[source.basis]} · ${source.reliability} reliability`}
    >
      <span className="rel-dot" />
      {compact ? source.publisher.split(' (')[0] : `${source.publisher.split(' (')[0]} · ${basisLabel[source.basis]}`}
    </a>
  )
}
