import type { ScenarioSolution } from '../types/solution'

const solutionModules = import.meta.glob<ScenarioSolution>(
  '../data/solutions/*.json',
  { eager: true, import: 'default' },
)

const solutions = Object.values(solutionModules)

export function getSolutionByScenarioId(scenarioId: string): ScenarioSolution | undefined {
  return solutions.find(solution => solution.scenarioId === scenarioId)
}
