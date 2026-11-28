import type { InvestigationStepConfig } from '../../../shared/types/gameplay'
import type { SqlQueryResult } from '../types/query'

export interface InvestigationFeedback {
  success: boolean
  message: string
  consultedTables: string[]
}

export function evaluateInvestigationQuery(
  step: InvestigationStepConfig,
  query: string,
  result: SqlQueryResult,
): InvestigationFeedback {
  const sql = normalizeQuery(query)
  const queryTables = getQueryTables(sql)
  const consultedTables = step.requiredTables.filter(
    table => queryTables.includes(table.toLowerCase()),
  )
  const missingTables = step.requiredTables.filter(
    table => !queryTables.includes(table.toLowerCase()),
  )

  if (missingTables.length > 0) {
    return failure(
      consultedTables,
      `Inclua também a tabela ${missingTables.join(' e ')} para completar esta etapa.`,
    )
  }

  const validation = step.validation
  if (validation) {
    const keywordError = checkRequiredKeywords(validation.requiredKeywords, sql)
    if (keywordError) return failure(consultedTables, keywordError)

    if (validation.requireWhere && !/\bWHERE\b/i.test(sql)) {
      return failure(
        consultedTables,
        'Esta etapa precisa de um filtro. Adicione o bloco WHERE e informe a condição.',
      )
    }

    const conditionError = checkRequiredConditions(validation.requiredConditions, sql)
    if (conditionError) return failure(consultedTables, conditionError)

    const selectError = checkSelectedItems(validation.requiredSelectItems, sql)
    if (selectError) return failure(consultedTables, selectError)

    const columnsError = checkExpectedColumns(validation.expectedColumns, result.columns)
    if (columnsError) return failure(consultedTables, columnsError)

    if (
      validation.expectedRowCount !== undefined &&
      result.rows.length !== validation.expectedRowCount
    ) {
      return failure(
        consultedTables,
        `A consulta retornou ${result.rows.length} registro(s). Revise os blocos e os filtros desta etapa.`,
      )
    }

    if (validation.column && validation.expectedValues) {
      const valuesError = checkExpectedValues(
        validation.column,
        validation.expectedValues,
        result,
      )
      if (valuesError) return failure(consultedTables, valuesError)
    } else if (result.rows.length === 0) {
      return failure(
        consultedTables,
        'A consulta não encontrou registros. Confira os valores e os filtros utilizados.',
      )
    }
  } else if (result.rows.length === 0) {
    return failure(
      consultedTables,
      'A consulta não encontrou registros. Confira os valores e os filtros utilizados.',
    )
  }

  return {
    success: true,
    consultedTables,
    message: 'Consulta correta para esta etapa. Observe os registros encontrados: eles são pistas para a investigação.',
  }
}

function normalizeQuery(query: string) {
  return query.replace(/[\n\r]+/g, ' ').replace(/\s+/g, ' ').trim()
}

function getConsultedTables(step: InvestigationStepConfig, query: string) {
  const matches = query.matchAll(/\b(?:FROM|JOIN)\s+([a-zA-Z_]\w*)/gi)
  const queryTables = [...matches].map(match => match[1].toLowerCase())

  return step.requiredTables
    .filter(table => queryTables.includes(table.toLowerCase()))
}

function checkRequiredKeywords(keywords: string[] | undefined, query: string) {
  for (const keyword of keywords ?? []) {
    const pattern = new RegExp(`\\b${escapeRegExp(keyword)}\\b`, 'i')

    if (!pattern.test(query)) {
      return `Use o bloco ${keyword.toUpperCase()} para praticar o conceito desta etapa.`
    }
  }

  return null
}

function checkRequiredConditions(conditions: string[] | undefined, query: string) {
  const normalizedQuery = normalizeConditionSpacing(query)
  const missingCondition = conditions?.find(condition => {
    return !normalizedQuery.includes(normalizeConditionSpacing(condition))
  })

  if (!missingCondition) return null

  return 'Confira o campo, o operador e o valor usados no filtro ou no relacionamento desta etapa.'
}

function checkSelectedItems(items: string[] | undefined, query: string) {
  if (!items?.length) return null

  const selectClause = query.match(/\bSELECT\b([\s\S]*?)\bFROM\b/i)?.[1] ?? ''
  const selectedItems = selectClause.split(',').map(item => item.trim().toLowerCase())
  const missingItems = items.filter(item => !selectedItems.includes(item.toLowerCase()))

  if (missingItems.length === 0) return null

  return `No SELECT, inclua também: ${missingItems.join(', ')}.`
}

function checkExpectedColumns(columns: string[] | undefined, resultColumns: string[]) {
  if (!columns?.length) return null

  const actualColumns = resultColumns.map(getColumnName)
  const missingColumns = columns.filter(column => !actualColumns.includes(column.toLowerCase()))

  if (missingColumns.length === 0) return null

  return `O resultado precisa mostrar as colunas ${missingColumns.join(' e ')}. Confira os blocos selecionados.`
}

function checkExpectedValues(
  column: string,
  expectedValues: Array<string | number>,
  result: SqlQueryResult,
) {
  const columnIndex = result.columns.findIndex(
    name => getColumnName(name) === column.toLowerCase(),
  )

  if (columnIndex === -1) {
    return `O resultado precisa mostrar a coluna ${column}. Inclua-a no SELECT ou use *.`
  }

  const actual = [...new Set(result.rows.map(row => String(row[columnIndex])))].sort()
  const expected = [...new Set(expectedValues.map(String))].sort()

  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    return 'O resultado ainda não corresponde à missão. Confira os valores retornados e ajuste a consulta.'
  }

  return null
}

function getColumnName(column: string) {
  return (column.toLowerCase().split('.').pop() ?? column.toLowerCase())
}

function normalizeConditionSpacing(value: string) {
  return value
    .toLowerCase()
    .replace(/\s*(>=|<=|<>|!=|=|>|<)\s*/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim()
}

function escapeRegExp(value: string) {
  const specialCharacters = '.+*?^$()[]{}|\\'

  return [...value]
    .map(character => (
      specialCharacters.includes(character) ? `\\${character}` : character
    ))
    .join('')
}

function failure(consultedTables: string[], message: string): InvestigationFeedback {
  return { success: false, consultedTables, message }
}
