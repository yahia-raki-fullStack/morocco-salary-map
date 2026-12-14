import type { Source } from '../api'
import { basisLabel } from '../format'

const relText = {
  high: 'Official figure',
  medium: 'Large survey, not official',
  low: 'Indicative, no survey cited',
}

export default function Sources({ sources }: { sources: Source[] }) {
  return (
    <section className="section" id="sources">
      <div className="section-head">
        <p className="kicker">06 · Sources</p>
        <h2>
          Where every number <em>comes from</em>.
        </h2>
        <p className="lede">
          Morocco has no single official salary survey by job. These sources disagree, so each figure keeps its source,
          its basis and a reliability rating.
        </p>
      </div>
      <div className="source-grid">
        {sources.map((s) => (
          <a key={s.key} className={`source-card rel-${s.reliability}`} href={s.url} target="_blank" rel="noreferrer">
            <span className="source-rel">
              <span className="rel-dot" /> {relText[s.reliability]}
            </span>
            <strong>{s.name}</strong>
            <span className="muted">
              {s.publisher}
              {s.published_on ? ` · ${new Date(s.published_on).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}` : ''}
            </span>
            <span className="source-basis">{basisLabel[s.basis]}</span>
            {s.note && <span className="fineprint">{s.note}</span>}
          </a>
        ))}
      </div>
    </section>
  )
}
