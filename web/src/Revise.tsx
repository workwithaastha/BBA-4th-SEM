import { dayNum, dueLabel } from './store'
import type { Rem, Und } from './store'
import Icon from './Icon'

const GAPS: [string, number][] = [
  ['Tomorrow', 1],
  ['In 3 days', 3],
  ['In a week', 7],
  ['In 2 weeks', 14],
]

/** "Do you want a reminder to revise this?" chips. Shows the chosen date and lets her clear it. */
export function RemindRow({ rem, onSet, what }: { rem: Rem | undefined; onSet: (days: number | null) => void; what: string }) {
  const today = dayNum()
  const due = rem && rem.due <= today
  return (
    <div className="und-rem" role="group" aria-label={`Revision reminder for ${what}`}>
      <span className="und-q">
        <Icon name="clock" size={15} /> Remind me to revise this
      </span>
      {GAPS.map(([l, d]) => (
        <button key={d} type="button" className={rem && !due && rem.due === today + d ? 'chip on' : 'chip'} aria-pressed={!!rem && !due && rem.due === today + d} onClick={() => onSet(d)}>
          {l}
        </button>
      ))}
      {rem && (
        <>
          <span className={due ? 'und-when due' : 'und-when'}>{due ? 'Revision due now' : `Reminder ${dueLabel(rem.due)}`}</span>
          <button type="button" className="chip" onClick={() => onSet(null)}>
            Remove
          </button>
        </>
      )}
    </div>
  )
}

/** "Did you understand?" for one note section: Got it / Not sure, then the reminder row. */
export function SectionCheck({ und, rem, onUnd, onRem, title }: { und: Und | undefined; rem: Rem | undefined; onUnd: (v: Und | null) => void; onRem: (days: number | null) => void; title: string }) {
  const due = !!rem && rem.due <= dayNum()
  return (
    <div className={`und${und === 'unsure' ? ' unsure' : ''}${due ? ' due' : ''}`}>
      {due && (
        <p className="und-due">
          <Icon name="clock" size={15} /> Time to revise this part. Read it again, then tell us how it went.
        </p>
      )}
      <div className="und-row">
        <span className="und-q">{due ? 'After revising, did you understand it?' : 'Did you understand this part?'}</span>
        <button type="button" className={und === 'got' ? 'und-btn yes on' : 'und-btn yes'} aria-pressed={und === 'got'} onClick={() => { onUnd(und === 'got' ? null : 'got'); if (und !== 'got' && due) onRem(null) }}>
          <Icon name="check" size={15} /> Yes, got it
        </button>
        <button type="button" className={und === 'unsure' ? 'und-btn no on' : 'und-btn no'} aria-pressed={und === 'unsure'} onClick={() => { onUnd(und === 'unsure' ? null : 'unsure'); if (und !== 'unsure' && !rem) onRem(1) }}>
          Not sure yet
        </button>
      </div>
      {und === 'unsure' && !due && <p className="und-tip">No worry. We set a reminder for tomorrow. Change it below if you like.</p>}
      <RemindRow rem={rem} onSet={onRem} what={title} />
    </div>
  )
}

/** The same question for the whole unit, with a summary of its sections. */
export function UnitCheck({ total, got, unsure, und, rem, onUnd, onRem, onJump, unsureList }: { total: number; got: number; unsure: number; und: Und | undefined; rem: Rem | undefined; onUnd: (v: Und | null) => void; onRem: (days: number | null) => void; onJump: (id: string) => void; unsureList: { id: string; title: string }[] }) {
  return (
    <section className="und-unit" aria-label="Unit revision check">
      <h3>
        <Icon name="target" size={20} /> Unit check
      </h3>
      <p className="und-sum">
        <b>{got}</b> of {total} parts understood{unsure > 0 ? <> · <b className="warnc">{unsure}</b> to revise</> : null}
      </p>
      {unsureList.length > 0 && (
        <div className="chips">
          {unsureList.map((u) => (
            <button key={u.id} type="button" className="chip" onClick={() => onJump(u.id)}>
              {u.title.replace(/\s*\(.*\)$/, '')}
            </button>
          ))}
        </div>
      )}
      <div className="und-row">
        <span className="und-q">Did you understand this whole unit?</span>
        <button type="button" className={und === 'got' ? 'und-btn yes on' : 'und-btn yes'} aria-pressed={und === 'got'} onClick={() => onUnd(und === 'got' ? null : 'got')}>
          <Icon name="check" size={15} /> Yes, I get it
        </button>
        <button type="button" className={und === 'unsure' ? 'und-btn no on' : 'und-btn no'} aria-pressed={und === 'unsure'} onClick={() => { onUnd(und === 'unsure' ? null : 'unsure'); if (und !== 'unsure' && !rem) onRem(3) }}>
          Need another read
        </button>
      </div>
      <RemindRow rem={rem} onSet={onRem} what="this unit" />
    </section>
  )
}
