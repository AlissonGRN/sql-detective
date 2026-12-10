import type { SqlClause, SqlDiagnostic } from '../types/diagnostic'

export function getFriendlySqlError(error: unknown, query = ''): SqlDiagnostic {
  const message = error instanceof Error ? error.message : ''

  if (!message) {
    return diagnostic(
      'Erro ao executar consulta',
      'Não foi possível executar a consulta.',
      'O jogo não conseguiu identificar a causa do problema.',
      'Revise os blocos montados e tente novamente.',
      'error',
      query,
    )
  }

  if (/consulta está vazia/i.test(message)) {
    return diagnostic(
      'Consulta vazia',
      'Ainda não há blocos suficientes para executar uma consulta.',
      'Uma consulta SELECT precisa indicar quais informações serão exibidas e de qual tabela elas virão.',
      'Adicione os blocos necessários à área de montagem.',
      'warning',
      query,
      'SELECT',
    )
  }

  if (/apenas consultas SELECT são permitidas/i.test(message)) {
    return diagnostic(
      'Comando não permitido',
      'Nesta investigação, somente consultas SELECT podem ser executadas.',
      'O exercício foi preparado para consultar e analisar os dados, sem alterar o banco de dados.',
      'Monte uma consulta começando pelo bloco SELECT.',
      'warning',
      query,
      'SELECT',
    )
  }

  if (/execute apenas uma consulta por vez/i.test(message)) {
    return diagnostic(
      'Mais de uma consulta',
      'Execute uma consulta por vez.',
      'O construtor deve enviar apenas uma instrução SQL em cada execução.',
      'Remova os blocos que iniciam uma segunda consulta.',
      'warning',
      query,
    )
  }

  const missingTable = message.match(/no such table:\s*["']?([^"']+)["']?/i)
  if (missingTable) {
    const tableName = cleanIdentifier(missingTable[1])
    return diagnostic(
      'Tabela não encontrada',
      'A tabela "' + tableName + '" não existe no banco desta investigação.',
      'O nome informado depois de FROM ou JOIN precisa corresponder a uma tabela disponível.',
      'Abra o explorador do banco de dados e confira o nome da tabela.',
      'error',
      query,
      findRelatedClause(query, tableName) ?? 'FROM',
      tableName,
    )
  }

  const ambiguousColumn = message.match(/ambiguous column name:\s*["']?([^"']+)["']?/i)
  if (ambiguousColumn) {
    const columnName = cleanIdentifier(ambiguousColumn[1])
    return diagnostic(
      'Coluna ambígua',
      'A coluna "' + columnName + '" aparece em mais de uma tabela da consulta.',
      'Quando tabelas relacionadas possuem colunas com o mesmo nome, o SQLite precisa saber de qual tabela o dado deve ser lido.',
      'Informe a tabela junto da coluna, por exemplo: tabela.' + columnName + '.',
      'error',
      query,
      findRelatedClause(query, columnName),
      columnName,
    )
  }

  const missingColumn = message.match(/no such column:\s*["']?([^"']+)["']?/i)
  if (missingColumn) {
    const columnName = cleanIdentifier(missingColumn[1])
    return diagnostic(
      'Coluna não encontrada',
      'A coluna "' + columnName + '" não foi encontrada nas tabelas consultadas.',
      'O nome da coluna pode estar escrito incorretamente ou pertencer a outra tabela.',
      'Confira as colunas disponíveis no explorador. Em consultas com JOIN, verifique também a tabela de origem.',
      'error',
      query,
      findRelatedClause(query, columnName),
      columnName,
    )
  }

  const missingFunction = message.match(/no such function:\s*([\w]+)/i)
  if (missingFunction) {
    return diagnostic(
      'Função SQL desconhecida',
      'A função "' + missingFunction[1] + '" não é reconhecida pelo banco de dados deste jogo.',
      'O mecanismo SQL utilizado na investigação oferece um conjunto específico de funções.',
      'Confira o glossário e utilize uma função compatível com SQLite.',
      'error',
      query,
      'SELECT',
    )
  }

  if (/wrong number of arguments to function/i.test(message)) {
    return diagnostic(
      'Argumentos da função incorretos',
      'Uma função SQL recebeu uma quantidade de argumentos diferente da esperada.',
      'Algumas funções precisam de um ou mais valores dentro dos parênteses.',
      'Confira o exemplo da função e revise os valores informados.',
      'error',
      query,
      'SELECT',
    )
  }

  if (/misuse of aggregate|aggregate functions are not allowed/i.test(message)) {
    return diagnostic(
      'Agregação utilizada incorretamente',
      'A função de agregação foi utilizada em uma parte incompatível da consulta.',
      'Funções como COUNT, SUM e AVG possuem regras específicas de uso. Em alguns casos, o filtro dos grupos deve ser feito com HAVING.',
      'Revise onde a função aparece e confira se a consulta precisa de GROUP BY.',
      'error',
      query,
      findRelatedClause(query) ?? 'SELECT',
    )
  }

  if (/incomplete input/i.test(message)) {
    return diagnostic(
      'Consulta incompleta',
      'A consulta terminou antes de todos os elementos necessários serem informados.',
      'Isso pode acontecer quando falta uma tabela, uma condição, um valor ou o fechamento de parênteses ou aspas.',
      'Revise a ordem dos blocos e confira se todas as partes abertas foram concluídas.',
      'error',
      query,
      findRelatedClause(query),
    )
  }

  const unrecognizedToken = message.match(/unrecognized token:\s*["']?(.+?)["']?$/i)
  if (unrecognizedToken) {
    return diagnostic(
      'Símbolo não reconhecido',
      'O trecho "' + unrecognizedToken[1] + '" não foi reconhecido como parte de uma consulta SQL válida.',
      'Pode haver um caractere, operador ou valor inserido de forma incorreta.',
      'Revise o bloco correspondente e utilize os operadores disponíveis nesta etapa.',
      'error',
      query,
      findRelatedClause(query),
    )
  }

  const syntaxNear = message.match(/near\s+["']([^"']+)["']:\s*syntax error/i)
  if (syntaxNear) {
    const token = syntaxNear[1]
    return diagnostic(
      'Erro de sintaxe',
      'O banco encontrou um problema próximo de "' + token + '".',
      'A ordem dos blocos ou a combinação dos elementos SQL pode estar incorreta.',
      'Confira a posição do trecho indicado e revise os blocos imediatamente anteriores.',
      'error',
      query,
      findRelatedClause(query, token),
      token,
    )
  }

  if (/syntax error/i.test(message)) {
    return diagnostic(
      'Erro de sintaxe',
      'A consulta possui uma combinação de blocos que não forma um comando SQL válido.',
      'Comandos SQL seguem uma ordem. Por exemplo, SELECT vem antes de FROM, e WHERE aparece depois da tabela.',
      'Revise a prévia da consulta e confira a ordem dos blocos.',
      'error',
      query,
      findRelatedClause(query),
    )
  }

  if (/datatype mismatch/i.test(message)) {
    return diagnostic(
      'Tipos de dados incompatíveis',
      'A comparação utiliza valores de tipos incompatíveis.',
      'Verifique se a coluna e o valor comparado representam o mesmo tipo de informação, como texto ou número.',
      'Confira o tipo da coluna no explorador do banco de dados.',
      'error',
      query,
      'WHERE',
    )
  }

  return diagnostic(
    'Não foi possível executar a consulta',
    'O banco de dados não conseguiu executar esta combinação de blocos.',
    'A causa não foi identificada automaticamente. A mensagem técnica foi ocultada para não confundir a investigação.',
    'Confira a prévia SQL, revise os blocos e tente novamente. Se o problema continuar, registre a etapa e a consulta para análise.',
    'error',
    query,
    findRelatedClause(query),
  )
}

export function createSystemDiagnostic(): SqlDiagnostic {
  return {
    source: 'system',
    severity: 'error',
    title: 'Banco de dados indisponível',
    message: 'O jogo não conseguiu preparar o banco de dados desta investigação.',
    explanation: 'Sem o banco pronto, não é possível executar consultas nem validar as evidências.',
    suggestion: 'Atualize a página. Se o problema continuar, tente novamente mais tarde.',
  }
}

function diagnostic(
  title: string,
  message: string,
  explanation: string,
  suggestion: string,
  severity: SqlDiagnostic['severity'],
  query: string,
  relatedClause?: SqlClause,
  token?: string,
): SqlDiagnostic {
  return {
    source: 'execution',
    severity,
    title,
    message,
    explanation,
    suggestion,
    relatedClause: relatedClause ?? (token ? findRelatedClause(query, token) : undefined),
  }
}

function cleanIdentifier(value: string) {
  return value.trim().replace(/^["']|["']$/g, '')
}

function findRelatedClause(query: string, token?: string): SqlClause | undefined {
  if (!query.trim()) return undefined

  const normalized = query.toUpperCase()
  const tokenIndex = token
    ? normalized.lastIndexOf(token.toUpperCase())
    : normalized.length

  const markers: Array<{ clause: SqlClause; pattern: RegExp }> = [
    { clause: 'SELECT', pattern: /\bSELECT\b/g },
    { clause: 'FROM', pattern: /\bFROM\b/g },
    { clause: 'JOIN', pattern: /\bJOIN\b/g },
    { clause: 'ON', pattern: /\bON\b/g },
    { clause: 'WHERE', pattern: /\bWHERE\b/g },
    { clause: 'GROUP BY', pattern: /\bGROUP\s+BY\b/g },
    { clause: 'ORDER BY', pattern: /\bORDER\s+BY\b/g },
    { clause: 'LIMIT', pattern: /\bLIMIT\b/g },
  ]

  let closest: { clause: SqlClause; index: number } | undefined

  for (const marker of markers) {
    marker.pattern.lastIndex = 0
    let match = marker.pattern.exec(normalized)

    while (match) {
      if (match.index <= tokenIndex && (!closest || match.index > closest.index)) {
        closest = { clause: marker.clause, index: match.index }
      }
      match = marker.pattern.exec(normalized)
    }
  }

  return closest?.clause
}
