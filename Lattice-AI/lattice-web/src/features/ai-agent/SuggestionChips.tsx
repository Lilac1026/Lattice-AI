import { Sparkles } from 'lucide-react'

export const DEFAULT_SUGGESTIONS = [
  'What is a lattice structure?',
  'How does LatticeAI generate lattice designs?',
  'How does material property prediction work?',
  'What does prediction error mean?',
  'How does Dig Deeper improve the search?',
  'Which candidate should I choose?',
  'How can I compare two lattice designs?',
  'What properties does Ti-6Al-4V have?',
  'How does the bone implant design section work?',
]

interface SuggestionChipsProps {
  onSelect: (question: string) => void
  disabled?: boolean
}

export function SuggestionChips({ onSelect, disabled = false }: SuggestionChipsProps) {
  return (
    <div className="space-y-2 p-1">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
        <Sparkles className="h-3 w-3 text-accent" />
        <span>Suggested Questions</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {DEFAULT_SUGGESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(q)}
            className="rounded-full border border-line bg-surface-2 px-3 py-1 text-left text-xs text-text transition-colors hover:border-accent/50 hover:bg-surface hover:text-accent disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  )
}

