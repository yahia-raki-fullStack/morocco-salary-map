import type { Source } from '../api'
import { basisLabel, trustLabel } from '../format'

export default function Sources({ sources }: { sources: Source[] }) {
  return (
    <section className="section" id="sources">
      <div className="section-head">
        <h2>Where the numbers come from</h2>
        <p className="lede">
          Morocco has no official salary survey by job, and the sources below disagree. So every figure on this page
          keeps its source, says whether it is gross pay, net pay or what candidates ask for, and says how far to trust
          it.
        </p>
      </div>
      <div className="table-wrap">
        <table className="sources">
          <thead>
            <tr>
              <th scope="col">Source</th>
              <th scope="col">What it measures</th>
              <th scope="col">Trust</th>
              <th scope="col">Notes</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((s) => (
              <tr key={s.key} className={`trust-${s.reliability}`}>
                <th scope="row">
                  <a href={s.url} target="_blank" rel="noreferrer">
                    {s.name}
                  </a>
                  <span>
                    {s.publisher}
                    {s.published_on
                      ? `, ${new Date(s.published_on).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}`
                      : ''}
                  </span>
                </th>
                <td>{basisLabel[s.basis]}</td>
                <td>
                  <span className="trust">{trustLabel[s.reliability]}</span>
                </td>
                <td className="note">{s.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
