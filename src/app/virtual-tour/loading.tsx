export default function VirtualTourLoading() {
  return (
    <div className="min-h-screen bg-midnight px-6 pb-20 pt-36 text-ivory">
      <div className="mx-auto max-w-[1560px]">
        <div className="h-8 w-56 animate-pulse bg-white/10" />
        <div className="mt-8 h-20 w-2/3 animate-pulse bg-white/10" />
        <div className="mt-12 h-[560px] animate-pulse border border-white/10 bg-white/5" />
      </div>
    </div>
  );
}
