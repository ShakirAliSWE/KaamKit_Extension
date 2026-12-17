import { Search } from 'lucide-react'

export function SearchField({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search tools',
  labelledBy,
}: {
  value: string
  onChange: (value: string) => void
  onSubmit?: () => void
  placeholder?: string
  labelledBy?: string
}) {
  return (
    <label className="kk-search">
      <button
        type="button"
        className="kk-icon-btn"
        aria-label="Search tools"
        onClick={(event) => {
          const input = event.currentTarget.parentElement?.querySelector('input')
          input?.focus()
        }}
      >
        <Search size={15} strokeWidth={1.75} />
      </button>
      <input
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : 'Search tools'}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') onSubmit?.()
        }}
      />
    </label>
  )
}
