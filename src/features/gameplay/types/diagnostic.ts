export type SqlDiagnosticSeverity = 'error' | 'warning' | 'success' | 'info'

export type SqlDiagnosticSource = 'execution' | 'validation' | 'system'

export type SqlClause =
  | 'SELECT'
  | 'FROM'
  | 'WHERE'
  | 'JOIN'
  | 'ON'
  | 'GROUP BY'
  | 'ORDER BY'
  | 'LIMIT'
  | 'CONSULTA'

export interface SqlDiagnostic {
  source: SqlDiagnosticSource
  severity: SqlDiagnosticSeverity
  title: string
  message: string
  explanation: string
  suggestion?: string
  relatedClause?: SqlClause
}
