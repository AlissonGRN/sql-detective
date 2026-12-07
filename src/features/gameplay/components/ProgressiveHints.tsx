import { useState } from 'react'

interface ProgressiveHintsProps {
  hints: string[]
}

const hintLabels = ['Orientação', 'Pista', 'Estratégia']

export function ProgressiveHints({ hints }: ProgressiveHintsProps) {
  const [visibleCount, setVisibleCount] = useState(0)
  const totalHints = Math.min(hints.length, hintLabels.length)
  const allHintsVisible = visibleCount >= totalHints

  if (totalHints === 0) return null

  const revealNextHint = () => {
    setVisibleCount(current => Math.min(current + 1, totalHints))
  }

  return (
    <section className="mb-5 border border-[#625c50] bg-[#292824] px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-mono text-xs font-bold tracking-wide text-[#e6dfcc]">
            Precisa de ajuda?
          </h3>
          <p className="mt-1 text-xs leading-5 text-[#bdb19e]">
            Revele uma dica por vez. As últimas ajudam mais, mas não mostram a consulta pronta.
          </p>
        </div>

        <span className="font-mono text-[10px] text-[#c5a56e]" aria-live="polite">
          {visibleCount} de {totalHints}
        </span>
      </div>

      {visibleCount > 0 && (
        <ol className="mt-4 space-y-3" aria-live="polite">
          {hints.slice(0, visibleCount).map((hint, index) => (
            <li key={index} className="flex gap-3 border-l-2 border-[#8c7650] py-1 pl-3">
              <span className="shrink-0 font-mono text-[9px] font-bold uppercase tracking-wider text-[#c5a56e]">
                {hintLabels[index]}
              </span>
              <p className="text-xs leading-5 text-[#d9ccb0]">{hint}</p>
            </li>
          ))}
        </ol>
      )}

      <button
        type="button"
        onClick={revealNextHint}
        disabled={allHintsVisible}
        className="mt-4 border border-[#8c7650] px-3 py-2 font-mono text-[10px] font-bold tracking-wide text-[#e6dfcc] transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-45"
      >
        {allHintsVisible
          ? 'TODAS AS DICAS REVELADAS'
          : visibleCount === 0
            ? 'MOSTRAR PRIMEIRA DICA'
            : 'MOSTRAR PRÓXIMA DICA'}
      </button>
    </section>
  )
}
