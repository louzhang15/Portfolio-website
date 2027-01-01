import "@/components/prototype/prototype.css";

/** The shape of a case study's first screen: top bar, photo, glass panel. */
export default function Loading() {
  return (
    <main className="proto flex min-h-[100svh] flex-col bg-[var(--bg-light)]">
      <div className="h-12 border-b border-[var(--border)] bg-[var(--bg)]" />
      <div role="status" aria-label="Loading the case study" className="flex flex-1 flex-col justify-end bg-[#e6e6ea] px-4 pb-4 md:px-10 md:pb-10 xl:px-16">
        <div className="mx-auto w-full max-w-[1352px] rounded-[20px] bg-white/80 p-6 md:p-8">
          <div className="skeleton h-10 w-56 max-w-full rounded-[8px]" />
          <div className="skeleton mt-6 h-5 w-80 max-w-full rounded-[6px]" />
          <div className="skeleton mt-6 h-11 w-48 max-w-full rounded-[10px]" />
        </div>
      </div>
    </main>
  );
}
