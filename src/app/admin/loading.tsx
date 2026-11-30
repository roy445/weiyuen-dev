export default function Loading() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-48 rounded bg-[#F3E3D3]" />
      <div className="mt-2 h-4 w-72 rounded bg-[#F3E3D3]" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-3xl border border-line bg-card p-5">
            <div className="h-3 w-20 rounded bg-[#F3E3D3]" />
            <div className="mt-3 h-8 w-16 rounded bg-[#F3E3D3]" />
          </div>
        ))}
      </div>
      <div className="mt-6 h-40 rounded-3xl border border-line bg-card" />
    </div>
  );
}
