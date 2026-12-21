export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-[#f5f1ea] px-6 pb-20 pt-32">
      <div className="mx-auto max-w-[1600px]">
        <div className="h-10 w-64 animate-pulse bg-midnight/10" />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="h-36 animate-pulse border border-midnight/10 bg-white"
            />
          ))}
        </div>
        <div className="mt-8 h-80 animate-pulse border border-midnight/10 bg-white" />
      </div>
    </div>
  );
}
