import { useEffect } from 'react'

interface SqlGlossaryProps {
  onClose: () => void
}

const entries = [
  { clause: 'SELECT', purpose: 'Escolhe quais informações serão exibidas no resultado.', example: 'SELECT name, age' },
  { clause: 'FROM', purpose: 'Indica a tabela onde os registros serão consultados.', example: 'FROM suspects' },
  { clause: 'WHERE', purpose: 'Filtra os registros que atendem a uma condição.', example: "WHERE occupation = 'Segurança'" },
  { clause: 'AND / OR', purpose: 'Combina condições: AND exige todas; OR aceita pelo menos uma.', example: "WHERE age > 30 AND occupation = 'Curadora'" },
  { clause: 'ORDER BY', purpose: 'Organiza os registros por uma ou mais colunas.', example: 'ORDER BY entry_time DESC' },
  { clause: 'JOIN', purpose: 'Combina registros de tabelas relacionadas.', example: 'JOIN visits ON visits.suspect_id = suspects.id' },
  { clause: 'GROUP BY', purpose: 'Agrupa registros que compartilham o mesmo valor.', example: 'GROUP BY occupation' },
  { clause: 'COUNT / SUM / AVG', purpose: 'Conta registros, soma valores ou calcula uma média.', example: 'SELECT COUNT(*) FROM suspects' },
]

export function SqlGlossary({ onClose }: SqlGlossaryProps) {
  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
      previousFocus?.focus()
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-3 sm:p-6" onMouseDown={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="sql-glossary-title" className="flex max-h-[90vh] w-full max-w-3xl flex-col border border-[#a18b68] bg-[#d9ccb0] text-[#29251f] shadow-2xl" onMouseDown={event => event.stopPropagation()}>
        <header className="flex items-center justify-between gap-3 border-b border-black/15 px-5 py-4 sm:px-6">
          <div>
            <p className="font-mono text-[9px] tracking-widest text-[#7b2020]">CONSULTA RÁPIDA</p>
            <h2 id="sql-glossary-title" className="font-serif text-2xl font-bold">Guia rápido SQL</h2>
          </div>
          <button type="button" autoFocus onClick={onClose} className="border border-[#756a58] px-3 py-2 font-mono text-xs hover:bg-black/5" aria-label="Fechar guia rápido">FECHAR ✕</button>
        </header>
        <div className="grid gap-3 overflow-y-auto p-4 sm:grid-cols-2 sm:p-6">
          {entries.map(entry => (
            <article key={entry.clause} className="border border-[#b3a78d] bg-[#eee5d2] p-4">
              <h3 className="mb-2 font-mono text-sm font-bold text-[#7b2020]">{entry.clause}</h3>
              <p className="mb-3 text-xs leading-5 text-[#4f473b]">{entry.purpose}</p>
              <code className="block overflow-x-auto border-l-2 border-[#8b7654] bg-[#302e29] px-3 py-2 text-[11px] leading-5 text-[#eee5d2]">{entry.example}</code>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
