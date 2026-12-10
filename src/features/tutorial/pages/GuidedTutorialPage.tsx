import { useState } from 'react'
import { Link } from 'react-router'
import { getInitialScenarioForCase } from '../../gameplay/services/scenarioService'
import { executeSelectQuery } from '../../gameplay/services/sqlEngine'
import { useScenarioDatabase } from '../../gameplay/hooks/useScenarioDatabase'

const scenario = getInitialScenarioForCase('case-001')

const lessons = [
  {
    title: 'Etapa 1 · Escolha as informações',
    objective: 'Consulte a tabela de suspeitos e escolha quais colunas deseja observar.',
    concept: 'SELECT define as colunas; FROM indica a tabela.',
    check: (sql: string) => /\bSELECT\b/i.test(sql) && /\bFROM\s+suspects\b/i.test(sql),
    hint: 'Confira se sua consulta escolhe pelo menos uma coluna e informa a tabela suspects.',
  },
  {
    title: 'Etapa 2 · Investigue um perfil',
    objective: 'Agora restrinja a consulta para encontrar registros que atendam a uma condição.',
    concept: 'WHERE filtra linhas. Use uma coluna, um operador e um valor.',
    check: (sql: string) => /\bSELECT\b/i.test(sql) && /\bFROM\s+suspects\b/i.test(sql) && /\bWHERE\b/i.test(sql),
    hint: 'A consulta já precisa ter SELECT e FROM. Acrescente uma condição depois de WHERE.',
  },
  {
    title: 'Etapa 3 · Organize as evidências',
    objective: 'Organize os registros para facilitar a comparação entre os suspeitos.',
    concept: 'ORDER BY organiza o resultado; DESC inverte a ordem padrão.',
    check: (sql: string) => /\bSELECT\b/i.test(sql) && /\bFROM\s+suspects\b/i.test(sql) && /\bORDER\s+BY\b/i.test(sql),
    hint: 'Inclua ORDER BY e indique a coluna que deve orientar a organização dos resultados.',
  },
]

export function GuidedTutorialPage() {
  const [step, setStep] = useState(0)
  const [query, setQuery] = useState('')
  const [feedback, setFeedback] = useState('')
  const [completed, setCompleted] = useState(false)
  const { database, isLoading, error } = useScenarioDatabase(scenario!)

  if (!scenario) return <main className="min-h-screen bg-[#151512] p-8 text-[#e6dfcc]">Treinamento indisponível.</main>

  const lesson = lessons[step]
  const runLesson = () => {
    if (!database) return
    try {
      if (!lesson.check(query)) {
        setFeedback(lesson.hint)
        return
      }
      const result = executeSelectQuery(database, query)
      if (result.rows.length === 0) {
        setFeedback('A consulta funcionou, mas não encontrou registros. Revise os valores e a condição utilizada.')
        return
      }
      if (step === lessons.length - 1) {
        setCompleted(true)
      } else {
        setStep(value => value + 1)
        setFeedback('Etapa concluída. A próxima habilidade foi liberada.')
      }
      setQuery('')
    } catch {
      setFeedback('O banco não conseguiu executar essa consulta. Revise a ordem dos blocos, os nomes das colunas e os valores.')
    }
  }

  return (
    <main className="min-h-screen bg-[#151512] px-4 py-6 text-[#e6dfcc] sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link to="/" className="font-mono text-xs text-[#c5a56e] hover:underline">← MENU PRINCIPAL</Link>
        <header className="mb-6 mt-6 border-b border-white/10 pb-5">
          <p className="font-mono text-[10px] tracking-[0.2em] text-[#c5a56e]">CASO #000 · TREINAMENTO DE RECRUTA</p>
          <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">Primeiros passos no SQL</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#bdb19e]">Aprenda a consultar as evidências do Museu Bellmont em três exercícios curtos. Cada etapa libera a seguinte quando sua consulta atende ao objetivo.</p>
        </header>
        <div className="mb-5 flex gap-2" aria-label={`Progresso do treinamento: etapa ${completed ? 3 : step + 1} de 3`}>
          {lessons.map((item, index) => <div key={item.title} className={`h-2 flex-1 ${index < step || completed ? 'bg-[#8ca47d]' : index === step ? 'bg-[#c5a56e]' : 'bg-[#504c43]'}`} />)}
        </div>
        {completed ? (
          <section className="border border-[#8ca47d] bg-[#263129] p-6" role="status">
            <p className="font-mono text-xs font-bold tracking-widest text-[#a8c39a]">TREINAMENTO CONCLUÍDO</p>
            <h2 className="mt-3 font-serif text-2xl font-bold">Recruta aprovado</h2>
            <p className="mt-2 text-sm leading-6 text-[#e6dfcc]">Você praticou seleção de colunas, filtros e ordenação. Essas habilidades serão usadas nas investigações reais.</p>
            <Link to="/cases" className="mt-5 inline-flex bg-[#c5a56e] px-5 py-3 font-mono text-xs font-bold text-[#28231b]">VER CASOS DISPONÍVEIS →</Link>
          </section>
        ) : (
          <section className="border border-[#625c50] bg-[#292824] p-5 sm:p-7">
            <p className="font-mono text-[10px] tracking-widest text-[#c5a56e]">{lesson.title}</p>
            <h2 className="mt-3 font-serif text-xl font-bold">Objetivo</h2>
            <p className="mt-2 text-sm leading-6 text-[#d9ccb0]">{lesson.objective}</p>
            <div className="mt-4 border-l-2 border-[#c5a56e] bg-[#181714] p-3 text-xs leading-5 text-[#d9ccb0]"><strong>Aprenda:</strong> {lesson.concept}</div>
            <label htmlFor="tutorial-query" className="mt-6 block font-mono text-[10px] font-bold tracking-widest text-[#c5a56e]">SUA CONSULTA SQL</label>
            <textarea id="tutorial-query" value={query} onChange={event => setQuery(event.target.value)} rows={4} spellCheck={false} placeholder="Escreva sua consulta SQL..." className="mt-2 w-full resize-y border border-[#625c50] bg-[#181714] p-4 font-mono text-sm leading-6 text-[#e6dfcc] outline-none focus:border-[#c5a56e]" />
            <div className="mt-3 border border-[#625c50] bg-[#181714] p-3 text-[11px] leading-5 text-[#bdb19e]"><strong className="text-[#c5a56e]">Esquema disponível:</strong> <code className="break-words">suspects(id INTEGER, name TEXT, age INTEGER, occupation TEXT)</code><p className="mt-1">Amostra: Laura Torres · 42 anos · Curadora.</p></div>
            <button type="button" onClick={runLesson} disabled={isLoading || Boolean(error) || !query.trim()} className="mt-4 w-full bg-[#7b2020] px-5 py-3 font-mono text-xs font-bold text-white transition hover:bg-[#963232] disabled:opacity-40 sm:w-auto">{isLoading ? 'PREPARANDO BANCO...' : 'EXECUTAR E VALIDAR →'}</button>
            {feedback && <p role="status" aria-live="polite" className="mt-4 border-l-2 border-[#c5a56e] bg-[#181714] p-3 text-sm leading-6 text-[#e6dfcc]">{feedback}</p>}
          </section>
        )}
      </div>
    </main>
  )
}
