export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center animate-fade-in">
      {Icon && (
        <div className="mb-4 p-4 rounded-full bg-dark-surface border border-dark-border">
          <Icon size={32} className="text-text-muted" />
        </div>
      )}
      <p className="text-lg font-medium text-text-secondary mb-1">{title}</p>
      {description && <p className="text-sm text-text-muted max-w-xs">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
