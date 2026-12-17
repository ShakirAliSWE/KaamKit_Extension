import type { ReactNode } from 'react'

export function EmptyState({
  icon,
  title,
  body,
}: {
  icon?: ReactNode
  title: string
  body: string
}) {
  return (
    <div className="kk-empty-state">
      {icon && <div className="kk-empty-state__icon">{icon}</div>}
      <h2>{title}</h2>
      <p>{body}</p>
    </div>
  )
}
