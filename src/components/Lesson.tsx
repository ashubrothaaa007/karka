import { useState } from 'react'
import { ArrowRight, Check, Lightbulb, RotateCcw, Star, X } from 'lucide-react'
import { matchesReply, tea } from '../data/tea'
import { advance, teaReward, type Progress } from '../services/storage'

type Props = {
  progress: Progress
  update: (patch: Partial<Progress>) => void
  leave: () => void
}

export default function Lesson({ progress, update, leave }: Props) {
  const [text, setText] = useState('')
  const [result, setResult] = useState<'retry' | 'correct' | null>(null)
  const { step, language } = progress
  const turn = tea[step]

  if (!turn) {
    return (
      <section className="lesson text-center">
        <Star className="mx-auto mb-3 fill-amber-300 text-amber-500" size={46} />
        <h2>Tea ordered!</h2>
        <p className="my-4">You ordered a tea, asked for less sugar, checked the price and thanked the shopkeeper.</p>
        <p className="mb-6 font-black text-green-800">1 mission complete · {teaReward} XP total</p>
        <button className="primary" onClick={() => update({ step: 0 })}>Practise again <RotateCcw size={18} /></button>
        <button className="secondary" onClick={leave}>Back home</button>
      </section>
    )
  }

  return (
    <section className="lesson">
      <div className="flex items-center justify-between">
        <strong>Tea shop · {step + 1} of {tea.length}</strong>
        <button className="icon" aria-label="Leave lesson" onClick={leave}><X size={20} /></button>
      </div>
      <progress value={step} max={tea.length} aria-label="Completed turns" />
      <h2>{turn.goal}</h2>
      <div className="my-4 rounded-2xl bg-[#eff5dc] p-4">
        <div className="mb-1 text-xs font-black uppercase tracking-widest">Biju · Shopkeeper</div>
        <b lang="ml" className="text-xl">{turn.owner.ml}</b>
        <p>{turn.owner.roman}</p>
        <p lang={language}>{turn.owner[language]}</p>
      </div>
      <p className="text-sm font-extrabold">Say aloud, then type or choose this reply</p>
      <button className="reply" disabled={result === 'correct'} onClick={() => {
        setText(turn.reply.ml)
        setResult('correct')
      }}>
        <b lang="ml">{turn.reply.ml}</b>
        <span>{turn.reply.roman}</span>
        <span lang={language}>{turn.reply[language]}</span>
      </button>
      <div aria-live="polite">
        {result && <p className="mb-3 flex items-start gap-2 text-sm font-bold">
          <Lightbulb className="shrink-0" size={18} />
          {result === 'correct' ? 'Well done! ' : 'Try the sample wording. '}{turn.tip}
        </p>}
      </div>
      {result === 'correct' ? (
        <div className="flex items-center gap-4">
          <button className="primary" onClick={() => update(advance(progress))}>
            {step + 1 === tea.length ? 'Finish' : 'Next'} <ArrowRight size={19} />
          </button>
          <button className="flex items-center gap-2 font-bold" onClick={() => { setResult(null); setText('') }}>
            <RotateCcw size={16} /> Retry
          </button>
        </div>
      ) : (
        <form className="flex gap-2" onSubmit={event => {
          event.preventDefault()
          setResult(matchesReply(turn, text) ? 'correct' : 'retry')
        }}>
          <input className="min-w-0 flex-1 rounded-xl border border-green-900/30 px-3"
            placeholder="Malayalam or Romanized" aria-label="Your reply"
            maxLength={160} value={text} onChange={event => { setText(event.target.value); setResult(null) }} />
          <button className="icon" disabled={!text.trim()} aria-label="Check answer"><Check /></button>
        </form>
      )}
    </section>
  )
}
