export function getFriendlySqlError(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'Não foi possível executar a consulta.'
  }

  const { message } = error

  const knownErrors = [
    {
      pattern: /no such table:\s*(.+)/i,
      explain: (name: string) =>
        `A tabela "${name}" não existe. Verifique as tabelas disponíveis no banco de dados.`,
    },
    {
      pattern: /no such column:\s*(.+)/i,
      explain: (name: string) =>
        `A coluna "${name}" não existe. Confira os nomes das colunas no explorador do banco.`,
    },
    {
      pattern: /ambiguous column name:\s*(.+)/i,
      explain: (name: string) =>
        `A coluna "${name}" existe em mais de uma tabela. Informe também o nome da tabela.`,
    },
  ]

  for (const { pattern, explain } of knownErrors) {
    const match = message.match(pattern)
    if (match) return explain(match[1])
  }

  if (/syntax error/i.test(message)) {
    return 'Há um erro de sintaxe na consulta. Verifique a ordem e a combinação dos blocos SQL.'
  }

  return message
}
