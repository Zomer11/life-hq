export function formatProactive({ type, title, body, recommendation }) {
  const lines = []
  if (type === 'insight') lines.push('**Insight**')
  else if (type === 'task') lines.push('**Next move**')
  else if (type === 'warning') lines.push('**Heads up**')
  else if (type === 'brief') lines.push('**Brief**')
  else lines.push('**TONY**')

  if (title) lines.push(title)
  if (body) lines.push(body)
  if (recommendation) lines.push(`→ ${recommendation}`)
  return lines.join('\n')
}

export function escalateTone(level, base) {
  if (level <= 0) return base
  if (level === 1) return `${base}\n\nStill open. Closing the loop matters.`
  return `${base}\n\nYou've deferred this more than once. Twenty focused minutes beats another ignore.`
}
