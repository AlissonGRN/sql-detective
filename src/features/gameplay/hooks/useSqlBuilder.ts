import { useRef, useState } from 'react'
import type { SqlBlockDefinition, SqlQueryBlock } from '../types/sql'

export function useSqlBuilder() {
  const [queryBlocks, setQueryBlocks] = useState<SqlQueryBlock[]>([])
  const nextId = useRef(0)

  function addBlockAt(block: SqlBlockDefinition, index?: number) {
    const queryBlock: SqlQueryBlock = {
      ...block,
      instanceId: `sql-block-${++nextId.current}`,
    }

    setQueryBlocks(current => {
      const next = [...current]
      const position = index === undefined
        ? next.length
        : Math.max(0, Math.min(index, next.length))

      next.splice(position, 0, queryBlock)
      return next
    })
  }

  function moveBlock(instanceId: string, targetIndex: number) {
    setQueryBlocks(current => {
      const sourceIndex = current.findIndex(block => block.instanceId === instanceId)
      if (sourceIndex === -1 || targetIndex < 0 || sourceIndex === targetIndex) return current

      const next = [...current]
      const [block] = next.splice(sourceIndex, 1)
      const position = sourceIndex < targetIndex ? targetIndex - 1 : targetIndex

      next.splice(Math.min(position, next.length), 0, block)
      return next
    })
  }

  function removeBlock(instanceId: string) {
    setQueryBlocks(current => current.filter(block => block.instanceId !== instanceId))
  }

  function clearQuery() {
    setQueryBlocks([])
  }

  const query = queryBlocks
    .map(block => block.value)
    .join(' ')
    .replace(/\s+,/g, ',')
    .replace(/\s+;/g, ';')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .trim()

  return {
    queryBlocks,
    query,
    addBlock: (block: SqlBlockDefinition) => addBlockAt(block),
    addBlockAt,
    moveBlock,
    removeBlock,
    clearQuery,
  }
}
