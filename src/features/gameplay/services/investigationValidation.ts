import type { InvestigationStepConfig } from '../../../shared/types/gameplay'
import type { SqlDiagnostic, SqlClause } from '../types/diagnostic'
import type { SqlQueryResult } from '../types/query'

export interface InvestigationFeedback {
  success: boolean
  message: string
  consultedTables: string[]
  diagnostic: SqlDiagnostic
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
      'Tabela necessária ainda não consultada',
      'A etapa também precisa analisar ' + formatList(missingTables) + '.',
      'Confira a missão e verifique se a consulta utiliza todas as tabelas necessárias.',
      'Revise a cláusula FROM ou JOIN.',
      'FROM',
    )
  }

  const validation = step.validation
  if (validation) {
    const missingKeyword = (validation.requiredKeywords ?? []).find(
      keyword => !hasKeyword(sql, keyword),
    )

    if (missingKeyword) {
      return missingKeywordFeedback(consultedTables, missingKeyword)
    }

    if (validation.requireWhere && !/\bWHERE\b/i.test(sql)) {
      return failure(
        consultedTables,
        'Filtro não informado',
        'Esta etapa precisa selecionar somente os registros que atendem a uma condição.',
        'Utilize WHERE depois da tabela e informe a condição que deseja verificar.',
        'A cláusula WHERE é utilizada para filtrar registros.',
        'WHERE',
      )
    }

    const missingCondition = (validation.requiredConditions ?? []).find(
      condition => !queryHasCondition(sql, condition),
    )

    if (missingCondition) {
      const isRelationship = isTableRelationship(missingCondition)

      return failure(
        consultedTables,
        isRelationship ? 'Relacionamento entre tabelas incompleto' : 'Filtro não corresponde à missão',
        isRelationship
          ? 'A consulta ainda não relaciona corretamente as colunas das tabelas envolvidas.'
          : 'A consulta foi executada, mas a condição utilizada não seleciona os registros esperados nesta etapa.',
        isRelationship
          ? 'Confira os nomes das tabelas e das colunas que representam a ligação entre os registros.'
          : 'Revise a coluna, o operador e o valor utilizados no filtro.',
        isRelationship
          ? 'A cláusula ON define como as linhas de duas tabelas devem ser relacionadas.'
          : 'A cláusula WHERE restringe os registros com base em uma condição.',
        isRelationship ? 'ON' : 'WHERE',
      )
    }

    const selectError = checkSelectedItems(validation.requiredSelectItems, sql)
    if (selectError) {
      return failure(
        consultedTables,
        'Colunas necessárias não selecionadas',
        selectError,
        'Confira a lista de colunas da tabela e ajuste os blocos que aparecem depois de SELECT.',
        'SELECT define quais colunas serão exibidas no resultado.',
        'SELECT',
      )
    }

    const columnsError = checkExpectedColumns(validation.expectedColumns, result.columns)
    if (columnsError) {
      return failure(
        consultedTables,
        'Resultado sem todas as informações necessárias',
        columnsError,
        'Confira a prévia da consulta e verifique os blocos de coluna selecionados.',
        'Revise quais colunas precisam aparecer no resultado da etapa.',
        'SELECT',
      )
    }

    if (
      validation.expectedRowCount !== undefined &&
      result.rows.length !== validation.expectedRowCount
    ) {
      return failure(
        consultedTables,
        'Quantidade de registros diferente do esperado',
        'A consulta retornou ' + result.rows.length + ' ' +
          (result.rows.length === 1 ? 'registro' : 'registros') +
          ', mas o resultado ainda não corresponde ao objetivo da etapa.',
        'Revise os filtros e verifique se a condição está incluindo ou excluindo registros demais.',
        'O número de linhas retornadas ajuda a perceber se o filtro está muito amplo ou restritivo.',
        'WHERE',
      )
    }

    if (validation.column && validation.expectedValues) {
      const valuesError = checkExpectedValues(
        validation.column,
        validation.expectedValues,
        result,
      )

      if (valuesError) {
        return failure(
          consultedTables,
          'Os valores encontrados não correspondem à missão',
          valuesError,
          'Observe os registros retornados e revise os critérios utilizados para selecionar os dados.',
          'Compare os valores exibidos com a informação solicitada na missão.',
          'WHERE',
        )
      }
    } else if (result.rows.length === 0) {
      return emptyResultFeedback(consultedTables)
    }
  } else if (result.rows.length === 0) {
    return emptyResultFeedback(consultedTables)
  }

  const successDiagnostic: SqlDiagnostic = {
    source: 'validation',
    severity: 'success',
    title: 'Etapa concluída',
    message: 'A consulta atende ao objetivo desta etapa.',
    explanation: 'Analise os registros encontrados. Eles são pistas que ajudam a compreender a investigação.',
    suggestion: 'Observe os identificadores e as informações que podem ser úteis nas próximas etapas.',
  }

  return {
    success: true,
    consultedTables,
    message: successDiagnostic.message,
    diagnostic: successDiagnostic,
  }
}

function missingKeywordFeedback(
  consultedTables: string[],
  keyword: string,
): InvestigationFeedback {
  const explanations: Record<string, {
    title: string
    message: string
    explanation: string
    suggestion: string
  }> = {
    WHERE: {
      title: 'Filtro não informado',
      message: 'A missão exige filtrar os registros antes de apresentar uma conclusão.',
      explanation: 'WHERE permite selecionar somente as linhas que atendem a uma condição.',
      suggestion: 'Adicione WHERE depois da tabela e revise qual informação precisa ser filtrada.',
    },
    JOIN: {
      title: 'Relacionamento entre tabelas ausente',
      message: 'Esta etapa precisa combinar informações de mais de uma tabela.',
      explanation: 'JOIN permite consultar registros de tabelas relacionadas em um único resultado.',
      suggestion: 'Confira quais tabelas participam da missão e adicione o bloco JOIN.',
    },
    ON: {
      title: 'Condição de relacionamento ausente',
      message: 'As tabelas foram mencionadas, mas ainda falta definir como seus registros se conectam.',
      explanation: 'ON informa quais colunas representam a relação entre as tabelas.',
      suggestion: 'Compare as colunas e os identificadores disponíveis nas tabelas envolvidas.',
    },
    AND: {
      title: 'Condição adicional ausente',
      message: 'A missão precisa combinar mais de uma condição ao mesmo tempo.',
      explanation: 'AND mantém somente os registros que atendem a todas as condições combinadas.',
      suggestion: 'Revise as informações solicitadas e verifique se falta uma segunda condição no filtro.',
    },
    FROM: {
      title: 'Tabela não informada',
      message: 'A consulta precisa indicar de onde os dados serão obtidos.',
      explanation: 'FROM informa qual tabela fornece os registros consultados.',
      suggestion: 'Adicione a tabela correspondente depois de FROM.',
    },
  }

  const details = explanations[keyword.toUpperCase()] ?? {
    title: 'Cláusula ' + keyword.toUpperCase() + ' necessária',
    message: 'A etapa exige o uso de ' + keyword.toUpperCase() + '.',
    explanation: 'Cada etapa apresenta um conceito SQL que precisa ser utilizado para resolver a missão.',
    suggestion: 'Revise a explicação da etapa e confira os blocos disponíveis.',
  }

  return failure(
    consultedTables,
    details.title,
    details.message,
    details.suggestion,
    details.explanation,
    toSqlClause(keyword),
  )
}

function emptyResultFeedback(consultedTables: string[]) {
  return failure(
    consultedTables,
    'Nenhum registro encontrado',
    'A consulta foi executada, mas não retornou registros para análise.',
    'Revise os valores informados nos filtros e confira se eles existem nas tabelas.',
    'WHERE restringe os registros. Uma condição muito específica ou um valor incorreto pode deixar o resultado vazio.',
    'WHERE',
  )
}

function hasKeyword(query: string, keyword: string) {
  const tokens: string[] = [...query.toUpperCase().matchAll(/[A-Z_][A-Z0-9_]*/g)]
    .map(match => match[0])

  return tokens.some(token => token === keyword.toUpperCase())
}

function queryHasCondition(query: string, condition: string) {
  const normalizedQuery = normalizeConditionSpacing(query)
  const normalizedCondition = normalizeConditionSpacing(condition)

  if (normalizedQuery.includes(normalizedCondition)) return true

  const equality = normalizedCondition.match(/^(.+?)\s*=\s*(.+)$/)
  if (!equality) return false

  const reversed = equality[2] + ' = ' + equality[1]
  return normalizedQuery.includes(reversed)
}

function isTableRelationship(condition: string) {
  return /^\s*[\w]+\.[\w]+\s*=\s*[\w]+\.[\w]+\s*$/i.test(condition)
}

function normalizeQuery(query: string) {
  return query.replace(/[\n\r]+/g, ' ').replace(/\s+/g, ' ').trim()
}

function getQueryTables(query: string) {
  const matches = query.matchAll(/\b(?:FROM|JOIN)\s+([a-zA-Z_]\w*)/gi)
  return [...matches].map(match => match[1].toLowerCase())
}

function checkSelectedItems(items: string[] | undefined, query: string) {
  if (!items?.length) return null

  const selectClause = query.match(/\bSELECT\b([\s\S]*?)\bFROM\b/i)?.[1] ?? ''
  const selectedItems = selectClause
    .split(',')
    .map(item => item.trim().toLowerCase().replace(/"/g, ''))

  if (selectedItems.includes('*')) return null

  const missingItems = items.filter(item => {
    const normalizedItem = item.toLowerCase().replace(/"/g, '')
    return !selectedItems.some(selected => selected === normalizedItem)
  })

  if (missingItems.length === 0) return null

  return 'O resultado precisa incluir ' + formatList(missingItems) + '.'
}

function checkExpectedColumns(columns: string[] | undefined, resultColumns: string[]) {
  if (!columns?.length) return null

  const actualColumns = resultColumns.map(getColumnName)
  const missingColumns = columns.filter(column => !actualColumns.includes(column.toLowerCase()))

  if (missingColumns.length === 0) return null

  return 'As colunas ' + formatList(missingColumns) +
    ' precisam aparecer no resultado. Confira os blocos selecionados.'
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
    return 'O resultado precisa mostrar a coluna ' + column + '. Inclua-a no SELECT ou utilize *.'
  }

  const actual = [...new Set(result.rows.map(row => String(row[columnIndex])))].sort()
  const expected = [...new Set(expectedValues.map(String))].sort()

  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    return 'Os valores retornados ainda não correspondem aos registros esperados para esta etapa.'
  }

  return null
}

function getColumnName(column: string) {
  return (column.toLowerCase().split('.').pop() ?? column.toLowerCase())
}

function normalizeConditionSpacing(value: string) {
  return value
    .toLowerCase()
    .replace(/"/g, '')
    .replace(/\s*(>=|<=|<>|!=|=|>|<)\s*/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim()
}

function formatList(items: string[]) {
  if (items.length === 1) return items[0]
  if (items.length === 2) return items[0] + ' e ' + items[1]
  return items.slice(0, -1).join(', ') + ' e ' + items[items.length - 1]
}

function toSqlClause(keyword: string): SqlClause | undefined {
  const supported: SqlClause[] = [
    'SELECT', 'FROM', 'WHERE', 'JOIN', 'ON', 'GROUP BY', 'ORDER BY', 'LIMIT',
  ]
  const normalized = keyword.toUpperCase()
  return supported.find(clause => clause === normalized)
}

function failure(
  consultedTables: string[],
  title: string,
  message: string,
  suggestion: string,
  explanation: string,
  relatedClause?: SqlDiagnostic['relatedClause'],
): InvestigationFeedback {
  const diagnostic: SqlDiagnostic = {
    source: 'validation',
    severity: 'warning',
    title,
    message,
    explanation,
    suggestion,
    relatedClause,
  }

  return {
    success: false,
    consultedTables,
    message,
    diagnostic,
  }
}
