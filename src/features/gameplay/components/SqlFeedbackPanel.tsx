import type { SqlDiagnostic } from '../types/diagnostic'

interface SqlFeedbackPanelProps {
  diagnostic: SqlDiagnostic
  variant?: 'dark' | 'light'
  hintLevel?: number
}

const severityStyles = {
  error: {
    dark: {
      border: 'border-[#b75b55]',
      background: 'bg-[#382321]',
      label: 'text-[#e59a91]',
      icon: '!',
    },
    light: {
      border: 'border-[#7b2020]',
      background: 'bg-[#7b2020]/10',
      label: 'text-[#7b2020]',
      icon: '!',
    },
  },
  warning: {
    dark: {
      border: 'border-[#c5a56e]',
      background: 'bg-[#332e23]',
      label: 'text-[#d8ba82]',
      icon: '?',
    },
    light: {
      border: 'border-[#a17b38]',
      background: 'bg-[#a17b38]/10',
      label: 'text-[#806024]',
      icon: '?',
    },
  },
  success: {
    dark: {
      border: 'border-[#8ca47d]',
      background: 'bg-[#263129]',
      label: 'text-[#a8c39a]',
      icon: '✓',
    },
    light: {
      border: 'border-[#557b4e]',
      background: 'bg-[#557b4e]/10',
      label: 'text-[#45663f]',
      icon: '✓',
    },
  },
  info: {
    dark: {
      border: 'border-[#7894a9]',
      background: 'bg-[#252f37]',
      label: 'text-[#a6c4d9]',
      icon: 'i',
    },
    light: {
      border: 'border-[#55748b]',
      background: 'bg-[#55748b]/10',
      label: 'text-[#3d6079]',
      icon: 'i',
    },
  },
} as const

export function SqlFeedbackPanel({
  diagnostic,
  variant = 'dark',
  hintLevel = 2,
}: SqlFeedbackPanelProps) {
  const style = severityStyles[diagnostic.severity][variant]
  const isDark = variant === 'dark'

  return (
    <section
      role={diagnostic.severity === 'error' ? 'alert' : 'status'}
      aria-live={diagnostic.severity === 'error' ? 'assertive' : 'polite'}
      className={`mt-4 border-l-4 ${style.border} ${style.background} px-4 py-4 ${isDark ? 'text-[#e6dfcc]' : 'text-[#28241d]'}`}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${style.border} ${style.label}`}
        >
          {style.icon}
        </span>

        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h3 className={`font-mono text-xs font-bold tracking-wide ${style.label}`}>
              {diagnostic.title}
            </h3>
            {diagnostic.relatedClause && (
              <span className={`rounded border px-2 py-0.5 font-mono text-[9px] font-bold ${style.border} ${style.label}`}>
                REVISE {diagnostic.relatedClause}
              </span>
            )}
          </div>

          <p className="text-sm leading-6">{diagnostic.message}</p>

          {diagnostic.explanation && (
            <div className={`mt-3 border-t pt-3 ${isDark ? 'border-white/10' : 'border-black/10'}`}>
              <p className={`mb-1 font-mono text-[9px] font-bold tracking-widest ${style.label}`}>
                ENTENDA O QUE ACONTECEU
              </p>
              <p className="text-xs leading-5 opacity-90">{diagnostic.explanation}</p>
            </div>
          )}

          {diagnostic.source === 'validation' && diagnostic.severity !== 'success' && (
            <p className={`mb-2 font-mono text-[9px] font-bold tracking-widest ${style.label}`}>DICA PROGRESSIVA · NÍVEL {Math.min(Math.max(hintLevel, 1), 2)} DE 2</p>
          )}

          {diagnostic.suggestion && (diagnostic.source !== 'validation' || hintLevel >= 2) && (
            <div className="mt-3">
              <p className={`mb-1 font-mono text-[9px] font-bold tracking-widest ${style.label}`}>
                COMO CONTINUAR
              </p>
              <p className="text-xs leading-5 opacity-90">{diagnostic.suggestion}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
