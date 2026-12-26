export function ListingSkeleton() {
  return (
    <div className="mx-auto max-w-screen-2xl px-5 pt-8 lg:px-10" aria-busy="true" aria-label="Loading">
      <div className="h-10 w-56 animate-pulse bg-stone" />
      <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 xl:grid-cols-4 lg:gap-x-5">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i}>
            <div className="aspect-[3/4] animate-pulse bg-stone" />
            <div className="mt-3 h-3 w-3/4 animate-pulse bg-stone" />
            <div className="mt-2 h-3 w-1/3 animate-pulse bg-stone" />
          </li>
        ))}
      </ul>
    </div>
  );
}
