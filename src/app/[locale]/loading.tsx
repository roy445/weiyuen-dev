export default function Loading() {
  return (
    <div className="mx-auto max-w-site animate-pulse px-4 py-14 sm:px-6" aria-busy="true" aria-label="Loading">
      <div className="h-4 w-32 rounded bg-[#F3E3D3]" />
      <div className="mt-6 h-10 w-3/4 rounded bg-[#F3E3D3]" />
      <div className="mt-4 h-5 w-1/2 rounded bg-[#F3E3D3]" />
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="overflow-hidden rounded-3xl border border-line bg-card">
            <div className="aspect-[16/9] bg-[#FFF1D6]" />
            <div className="space-y-3 p-5">
              <div className="h-4 w-1/3 rounded bg-[#F3E3D3]" />
              <div className="h-5 w-2/3 rounded bg-[#F3E3D3]" />
              <div className="h-4 w-full rounded bg-[#F3E3D3]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
