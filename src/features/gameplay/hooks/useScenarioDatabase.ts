import { useEffect, useState } from 'react'
import type { Database } from 'sql.js'
import { createScenarioDatabase } from '../services/sqlEngine'
import type { GameScenario } from '../types/database'

export function useScenarioDatabase(scenario: GameScenario) {
  const [database, setDatabase] = useState<Database | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let databaseToClose: Database | null = null

    setDatabase(null)
    setIsLoading(true)
    setError(null)

    createScenarioDatabase(scenario)
      .then(database => {
        databaseToClose = database

        if (cancelled) {
          database.close()
          return
        }

        setDatabase(database)
      })
      .catch((cause: unknown) => {
        if (cancelled) return

        setError(
          cause instanceof Error
            ? cause.message
            : 'Não foi possível carregar o banco.',
        )
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
      databaseToClose?.close()
    }
  }, [scenario])

  return { database, isLoading, error }
}
