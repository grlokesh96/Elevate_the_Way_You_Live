export function CatalogueSkeleton() {
  return (
    <div role="status" aria-label="Loading property listings">
      <span className="sr-only">Loading property listings…</span>
      <div className="mt-12 h-32 animate-pulse border border-midnight/10 bg-midnight/[0.04]" />
      <div className="mt-10 grid gap-7 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="border border-midnight/10 bg-white"
            aria-hidden="true"
          >
            <div className="aspect-[4/3] animate-pulse bg-midnight/[0.07]" />
            <div className="space-y-4 p-6">
              <div className="h-3 w-1/3 animate-pulse bg-midnight/[0.08]" />
              <div className="h-7 w-4/5 animate-pulse bg-midnight/[0.08]" />
              <div className="h-3 w-1/2 animate-pulse bg-midnight/[0.08]" />
              <div className="h-20 animate-pulse bg-midnight/[0.05]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PropertyDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading property details">
      <span className="sr-only">Loading property details…</span>
      <div className="h-[70svh] animate-pulse bg-midnight" />
      <div className="mx-auto max-w-[1440px] px-6 py-16 sm:px-10 lg:px-16">
        <div className="h-10 w-2/3 animate-pulse bg-midnight/[0.08]" />
        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="h-64 animate-pulse bg-midnight/[0.06] lg:col-span-2" />
          <div className="h-64 animate-pulse bg-midnight/[0.06]" />
        </div>
      </div>
    </div>
  );
}
