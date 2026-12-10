import { useState } from 'react'
import { Link } from 'react-router'
import { QueryResults } from '../../gameplay/components/QueryResults'
import { SqlBuilder } from '../../gameplay/components/SqlBuilder/SqlBuilder'
import { useScenarioDatabase } from '../../gameplay/hooks/useScenarioDatabase'
import { executeSelectQuery } from '../../gameplay/services/sqlEngine'
import { getInitialScenarioForCase } from '../../gameplay/services/scenarioService'
import type { SqlPaletteConfig } from '../../../shared/types/gameplay'
import type { SqlQueryResult } from '../../gameplay/types/query'
import type { SqlDiagnostic } from '../../gameplay/types/diagnostic'

const scenario = getInitialScenarioForCase('case-001')

interface TutorialStep {
  title: string
  objective: string
  clause: string
  explanation: string
  example: string
  palette: SqlPaletteConfig
  validate: (query: string, result: SqlQueryResult) => boolean
  success: string
  hint: string
}

const steps: TutorialStep[] = [
  {
    title: 'Etapa 1 · Escolha o que investigar',
    objective: 'O arquivo do museu contém uma lista de pessoas relacionadas ao caso. Monte uma consulta que mostre informações da tabela de suspeitos.',
    clause: 'SELECT + FROM',
    explanation: 'SQL é uma linguagem usada para fazer perguntas a um banco de dados. SELECT escolhe quais colunas você quer ver. FROM informa de qual tabela os dados serão retirados.',
    example: 'SELECT name FROM suspects',
    palette: {
      keywords: ['SELECT', 'FROM'],
      tables: ['suspects'],
      columns: ['name', 'age', 'occupation'],
      operators: [],
      values: [],
    },
    validate: (query, result) => /\\bSELECT\\b/i.test(query) && /\\bFROM\\s+suspects\\b/i.test(query) && result.rows.length > 0,
    success: 'Boa. SELECT escolheu a informação e FROM apontou a tabela onde ela está guardada.',
    hint: 'Sua consulta precisa começar escolhendo uma coluna com SELECT e depois indicar a tabela suspects com FROM.',
  },
  {
    title: 'Etapa 2 · Encontre um perfil específico',
    objective: 'A lista tem várias pessoas. Agora encontre somente os registros de quem trabalha como segurança.',
    clause: 'WHERE',
    explanation: 'WHERE adiciona um filtro. Ele faz o banco mostrar apenas as linhas que atendem à condição. Sem WHERE, a consulta pode retornar todos os registros da tabela.',
    example: "SELECT name FROM suspects WHERE occupation = 'Segurança'",
    palette: {
      keywords: ['SELECT', 'FROM', 'WHERE'],
      tables: ['suspects'],
      columns: ['name', 'occupation'],
      operators: ['='],
      values: ["'Segurança'", "'Curadora'", "'Restauradora'"],
    },
    validate: (query, result) => /\\bWHERE\\b/i.test(query) && /\\boccupation\\s*=\\s*'Segurança'/i.test(query) && result.rows.length > 0 && result.rows.length < 8,
    success: 'Filtro aplicado. WHERE restringiu a busca e retornou apenas os registros que correspondem à condição.',
    hint: "Depois de FROM suspects, use WHERE para comparar a coluna occupation com o valor 'Segurança'.",
  },
  {
    title: 'Etapa 3 · Organize as evidências',
    objective: 'Agora consulte o nome e a idade dos suspeitos que trabalham como segurança e organize os resultados do mais velho para o mais novo.',
    clause: 'ORDER BY',
    explanation: 'ORDER BY organiza as linhas usando uma coluna. ASC coloca em ordem crescente; DESC coloca em ordem decrescente. A ordenação não elimina registros, apenas muda a ordem em que aparecem.',
    example: "SELECT name, age FROM suspects WHERE occupation = 'Segurança' ORDER BY age DESC",
    palette: {
      keywords: ['SELECT', 'FROM', 'WHERE', 'ORDER BY', 'DESC'],
      tables: ['suspects'],
      columns: ['name', 'age', 'occupation'],
      operators: ['='],
      values: ["'Segurança'"],
      symbols: [','],
    },
    validate: (query, result) => /\\bWHERE\\b/i.test(query) && /\\bORDER\\s+BY\\s+age\\s+DESC\\b/i.test(query) && result.columns.includes('age') && result.rows.length > 0,
    success: 'Consulta organizada. Você selecionou colunas, filtrou os registros e ordenou o resultado.',
    hint: 'Mantenha o filtro WHERE e acrescente ORDER BY age DESC. Inclua age entre as colunas selecionadas para conferir a ordem.',
  },
]

export function GuidedTutorialPage() {
  const [stepIndex, setStepIndex] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [queryResult, setQueryResult] = useState<SqlQueryResult | null>(null)
  const [queryError, setQueryError] = useState<SqlDiagnostic | null>(null)
  const [completed, setCompleted] = useState(false)
  const { database, isLoading, error } = useScenarioDatabase(scenario!)

  if (!scenario) {
    return <main className="min-h-screen bg-[#151512] p-8 text-[#e6dfcc]">Treinamento indisponível.</main>
  }

  const step = steps[stepIndex]

  const handleExecute = (query: string) => {
    setFeedback('')
    setQueryResult(null)
    setQueryError(null)

    if (!database) {
      setFeedback('O banco de dados ainda não está pronto. Aguarde um instante e tente novamente.')
      return
    }

    try {
      const result = executeSelectQuery(database, query)
      setQueryResult(result)

      if (!step.validate(query, result)) {
        setFeedback(step.hint)
        return
      }

      setFeedback(step.success)
      if (stepIndex === steps.length - 1) {
        setCompleted(true)
      } else {
        setStepIndex(current => current + 1)
      }
    } catch {
      setQueryError({
        title: 'Não foi possível executar a consulta',
        message: 'O banco não conseguiu interpretar os blocos nesta ordem.',
        clause: 'Consulta SQL',
        suggestion: 'Confira a sequência dos blocos e se os nomes das colunas e valores correspondem aos disponíveis.',
        severity: 'error',
        source: 'syntax',
      } as SqlDiagnostic)
      setFeedback('A consulta tem um problema de montagem. Leia o diagnóstico e reorganize os blocos.')
    }
  }

  return (
    <main className="min-h-screen bg-[#151512] px-4 py-6 text-[#e6dfcc] sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Link to="/" className="font-mono text-xs text-[#c5a56e] hover:underline">← MENU PRINCIPAL</Link>

        <header className="mb-6 mt-6 border-b border-white/10 pb-5">
          <p className="font-mono text-[10px] tracking-[0.2em] text-[#c5a56e]">CASO #000 · TREINAMENTO DE RECRUTA</p>
          <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">Aprenda SQL montando consultas</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-[#bdb19e]">SQL é a linguagem usada para consultar e organizar informações guardadas em tabelas. Neste treinamento, você não precisa digitar código: monte cada consulta com os blocos, execute e veja o resultado no banco do Museu Bellmont.</p>
        </header>

        <section className="mb-5 grid gap-3 border border-[#625c50] bg-[#292824] p-4 sm:grid-cols-3 sm:p-5" aria-label="Como funciona uma consulta SQL">
          <article>
            <p className="font-mono text-xs font-bold text-[#d9a2a0]">SELECT</p>
            <p className="mt-1 text-xs leading-5 text-[#bdb19e]">Quais informações quero consultar?</p>
          </article>
          <article>
            <p className="font-mono text-xs font-bold text-[#9db8c7]">FROM</p>
            <p className="mt-1 text-xs leading-5 text-[#bdb19e]">Em qual tabela estão essas informações?</p>
          </article>
          <article>
            <p className="font-mono text-xs font-bold text-[#a9c29e]">WHERE / ORDER BY</p>
            <p className="mt-1 text-xs leading-5 text-[#bdb19e]">Quais registros quero filtrar e como quero organizá-los?</p>
          </article>
        </section>

        <div className="mb-5 flex gap-2" aria-label={`Progresso do treinamento: etapa ${completed ? 3 : stepIndex + 1} de 3`}>
          {steps.map((item, index) => <div key={item.title} className={`h-2 flex-1 ${index < stepIndex || completed ? 'bg-[#8ca47d]' : index === stepIndex ? 'bg-[#c5a56e]' : 'bg-[#504c43]'}`} />)}
        </div>

        {completed ? (
          <section className="border border-[#8ca47d] bg-[#263129] p-6" role="status">
            <p className="font-mono text-xs font-bold tracking-widest text-[#a8c39a]">TREINAMENTO CONCLUÍDO</p>
            <h2 className="mt-3 font-serif text-2xl font-bold">Recruta aprovado</h2>
            <p className="mt-2 text-sm leading-6 text-[#e6dfcc]">Você aprendeu a selecionar colunas com SELECT, indicar tabelas com FROM, filtrar com WHERE e ordenar com ORDER BY. Agora pode aplicar esses conceitos em uma investigação.</p>
            <Link to="/cases" className="mt-5 inline-flex bg-[#c5a56e] px-5 py-3 font-mono text-xs font-bold text-[#28231b]">VER CASOS DISPONÍVEIS →</Link>
          </section>
        ) : (
          <>
            <section className="mb-4 border-l-4 border-[#c5a56e] bg-[#292824] px-4 py-5 sm:px-6">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[10px] tracking-widest text-[#c5a56e]">{step.title}</p>
                <span className="border border-[#8b7654] px-2 py-1 font-mono text-[9px] text-[#d9ccb0]">CLÁUSULA: {step.clause}</span>
              </div>
              <h2 className="font-serif text-xl font-bold">Sua missão</h2>
              <p className="mt-2 text-sm leading-6 text-[#d9ccb0]">{step.objective}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="border border-[#625c50] bg-[#181714] p-3">
                  <p className="mb-1 font-mono text-[9px] font-bold tracking-widest text-[#c5a56e]">ENTENDA O SQL</p>
                  <p className="text-xs leading-5 text-[#d9ccb0]">{step.explanation}</p>
                </div>
                <div className="border border-[#625c50] bg-[#181714] p-3">
                  <p className="mb-1 font-mono text-[9px] font-bold tracking-widest text-[#c5a56e]">EXEMPLO DE ESTRUTURA</p>
                  <code className="block break-words font-mono text-xs leading-6 text-[#a9c29e]">{step.example}</code>
                  <p className="mt-1 text-[10px] leading-4 text-[#837c6e]">Use o exemplo para entender a ordem das cláusulas. Monte a consulta pelos blocos abaixo.</p>
                </div>
              </div>
            </section>

            <div className="mb-3 flex flex-wrap items-center gap-2" aria-live="polite">
              <span className={`border px-3 py-2 font-mono text-[10px] ${isLoading ? 'border-[#c5a56e] text-[#e2c58d]' : error ? 'border-[#b75b55] text-[#e59a91]' : 'border-[#8ca47d] text-[#b7c9ad]'}`}>
                {isLoading ? 'PREPARANDO BANCO...' : error ? 'ERRO NO BANCO' : 'BANCO DO MUSEU PRONTO'}
              </span>
              <span className="text-xs text-[#837c6e]">Clique nos blocos para adicioná-los à consulta. Você pode arrastá-los para mudar a ordem.</span>
            </div>

            <SqlBuilder
              key={stepIndex}
              tables={scenario.tables}
              paletteConfig={step.palette}
              disabled={isLoading || Boolean(error)}
              onExecute={handleExecute}
            />

            {feedback && <p role="status" aria-live="polite" className="mt-4 border-l-2 border-[#c5a56e] bg-[#292824] p-4 text-sm leading-6 text-[#e6dfcc]">{feedback}</p>}

            {(queryResult || queryError || isLoading) && (
              <div className="mt-5">
                <QueryResults result={queryResult} error={queryError} isDatabaseLoading={isLoading} />
              </div>
            )}
          </>
        )}
      </div>
    </main>
  )
}
