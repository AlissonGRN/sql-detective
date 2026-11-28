import { useCallback, useState } from 'react'
import type { InvestigationGuideConfig } from '../../../shared/types/gameplay'

export function useInvestigationProgress(guide: InvestigationGuideConfig) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0)
  const [consultedTables, setConsultedTables] = useState<Set<string>>(new Set())

  const currentStep = guide.steps[currentStepIndex]

  const registerSuccessfulQuery = useCallback((tableNames: string[]) => {
    const step = guide.steps[currentStepIndex]
    if (!step) return false

    const updatedTables = new Set(consultedTables)
    tableNames
      .filter(name => step.requiredTables.includes(name))
      .forEach(name => updatedTables.add(name))

    setConsultedTables(updatedTables)

    const stepIsComplete = step.requiredTables.every(name => updatedTables.has(name))
    if (!stepIsComplete) return false

    setCurrentStepIndex(index => Math.min(index + 1, guide.steps.length - 1))
    setConsultedTables(new Set())
    return true
  }, [guide.steps, currentStepIndex, consultedTables])

  return { currentStep, currentStepIndex, consultedTables, registerSuccessfulQuery }
}
