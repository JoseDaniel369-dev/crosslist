interface PlaceholderProps {
  title: string
  description: string
}

/** Pantalla provisional mientras se construye cada funcionalidad. */
export function Placeholder({ title, description }: PlaceholderProps) {
  return (
    <section className="py-6">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-neutral-600">{description}</p>
      <p className="mt-4 text-sm text-neutral-400">En construcción.</p>
    </section>
  )
}
