import {
  useEffect,
} from 'react'

import type {
  GameTable,
} from '../types/database'

interface TablePreviewModalProps {
  table: GameTable
  onClose: () => void
}

export function TablePreviewModal({
  table,
  onClose,
}: TablePreviewModalProps) {
  useEffect(() => {
    const handleKeyDown = (
      event: KeyboardEvent,
    ) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener(
      'keydown',
      handleKeyDown,
    )

    document.body.style.overflow =
      'hidden'

    return () => {
      document.removeEventListener(
        'keydown',
        handleKeyDown,
      )

      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <div
      className="
        fixed
        inset-0
        z-50
        flex
        items-center
        justify-center
        bg-black/80
        p-5
        backdrop-blur-sm
      "
      onMouseDown={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="table-title"
        onMouseDown={(event) =>
          event.stopPropagation()
        }
        className="
          flex
          max-h-[85vh]
          w-full
          max-w-5xl
          flex-col
          bg-[#d9ccb0]
          text-[#28241d]
          shadow-2xl
        "
      >
        {/* HEADER */}

        <header
          className="
            flex
            items-start
            justify-between
            gap-5
            border-b
            border-black/20
            px-6
            py-5
          "
        >
          <div>
            <p
              className="
                mb-1
                font-mono
                text-[9px]
                tracking-[0.2em]
                text-[#7b2020]
              "
            >
              TABELA
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <h2 id="table-title" className="font-serif text-3xl font-bold">{table.name}</h2>
              <button type="button" onClick={() => void navigator.clipboard?.writeText(table.name)} className="border border-[#8b7654] px-2 py-1 font-mono text-[9px] text-[#5e5547] hover:bg-black/5" aria-label={`Copiar nome da tabela ${table.name}`}>COPIAR TABELA</button>
            </div>

            <p
              className="
                mt-2
                max-w-xl
                font-serif
                text-sm
                leading-5
                text-[#645a49]
              "
            >
              {table.description}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="
              font-mono
              text-sm
              text-[#746957]
              transition
              hover:text-[#7b2020]
            "
          >
            ✕
          </button>
        </header>

        {/* METADATA */}

        <div
          className="
            flex
            flex-wrap
            gap-4
            border-b
            border-black/15
            px-6
            py-3
            font-mono
            text-[10px]
            text-[#6f6554]
          "
        >
          <span>
            {table.columns.length} colunas
          </span>

          <span>
            {table.rows.length} registros · amostra dos primeiros {Math.min(5, table.rows.length)}
          </span>
        </div>

        {/* TABLE */}

        <div
          className="
            flex-1
            overflow-auto
            p-6
          "
        >
          <table
            className="
              min-w-full
              border-collapse
              font-mono
              text-xs
            "
          >
            <thead>
              <tr>
                {table.columns.map(
                  (column) => (
                    <th
                      key={column.name}
                      className="
                        whitespace-nowrap
                        border
                        border-[#46423a]
                        bg-[#302e29]
                        px-4
                        py-3
                        text-left
                        text-[#eee5d2]
                      "
                    >
                      <div className="flex items-center gap-2">
                        <span>{column.name}</span>
                        <button type="button" onClick={() => void navigator.clipboard?.writeText(column.name)} title={`Copiar coluna ${column.name}`} aria-label={`Copiar nome da coluna ${column.name}`} className="rounded border border-white/20 px-1.5 py-0.5 text-[8px] text-[#eee5d2] hover:bg-white/10">COPIAR</button>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1 text-[8px] font-normal">
                        <span className="text-neutral-400">{column.type}</span>
                        {column.name.toLowerCase() === 'id' && <span className="border border-[#c5a56e]/60 px-1 text-[#e2c58d]">PK</span>}
                        {column.name.toLowerCase().endsWith('_id') && column.name.toLowerCase() !== 'id' && <span className="border border-[#8ca47d]/60 px-1 text-[#b7c9ad]">FK</span>}
                      </div>
                    </th>
                  ),
                )}
              </tr>
            </thead>

            <tbody>
              {table.rows.slice(0, 5).map(
                (row, rowIndex) => (
                  <tr
                    key={rowIndex}
                    className="
                      transition
                      hover:bg-black/5
                    "
                  >
                    {table.columns.map(
                      (column) => (
                        <td
                          key={
                            column.name
                          }
                          className="
                            max-w-[350px]
                            border
                            border-[#b3a78d]
                            px-4
                            py-3
                            align-top
                          "
                        >
                          {formatDatabaseValue(
                            row[
                            column.name
                            ],
                          )}
                        </td>
                      ),
                    )}
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>

        {/* FOOTER */}

        <footer
          className="
            flex
            justify-end
            border-t
            border-black/20
            px-6
            py-4
          "
        >
          <button
            type="button"
            onClick={onClose}
            className="
              border
              border-[#756a58]
              px-5
              py-3
              font-mono
              text-xs
              font-bold
              text-[#5e5547]
              transition
              hover:bg-black/5
            "
          >
            FECHAR
          </button>
        </footer>
      </section>
    </div>
  )
}

function formatDatabaseValue(
  value: string | number | null,
) {
  if (value === null) {
    return (
      <span className="text-neutral-500">
        NULL
      </span>
    )
  }

  return String(value)
}