export function Difficulty({ level }: { level: number }) {
  return (
    <span className="inline-flex gap-1" aria-label={`Сложность ${level} из 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={`h-1.5 w-4 rounded-full ${i < level ? "bg-red" : "bg-ink/15"}`} />
      ))}
    </span>
  );
}
