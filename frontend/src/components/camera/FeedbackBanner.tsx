import type { FormFeedback } from '../../lib/formRules'

const colors = {
  good: 'bg-emerald-900/60 border-emerald-500/40 text-emerald-300',
  warning: 'bg-yellow-900/60 border-yellow-500/40 text-yellow-300',
  error: 'bg-red-900/60 border-red-500/40 text-red-300',
}

const icons = { good: '✓', warning: '⚠', error: '✕' }

interface Props {
  feedback: FormFeedback | null
}

export default function FeedbackBanner({ feedback }: Props) {
  if (!feedback) return null
  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-lg border text-sm font-medium ${colors[feedback.severity]}`}>
      <span className="text-base">{icons[feedback.severity]}</span>
      <span>{feedback.message}</span>
      <div className="ml-auto flex gap-3 text-xs opacity-70">
        {Object.entries(feedback.angles).map(([k, v]) => (
          <span key={k}>{k}: <b>{v}°</b></span>
        ))}
      </div>
    </div>
  )
}
