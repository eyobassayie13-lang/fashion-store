export function ListingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="h-52 bg-mist lg:h-64" />
      <div className="h-18" />
      <ul className="grid grid-cols-2 gap-0.5 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="aspect-[5/8] animate-pulse bg-stone sm:aspect-[3/4]" />
        ))}
      </ul>
    </div>
  );
}
