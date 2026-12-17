export function PageHeader({
  title,
  description,
  onCrumb,
}: {
  title: string
  description: string
  onCrumb?: () => void
}) {
  return (
    <header className="kk-page-head">
      {onCrumb && (
        <nav className="kk-crumbs" aria-label="Breadcrumb">
          <button type="button" onClick={onCrumb}>
            KaamKit
          </button>
          <span aria-hidden="true">/</span>
          <span>{title}</span>
        </nav>
      )}
      <h1>{title}</h1>
      <p>{description}</p>
    </header>
  )
}
