export default function Loading() {
  return (
    <main className="grid min-h-screen place-items-center bg-white">
      <div role="status" aria-label="Loading" className="h-10 w-10 animate-spin rounded-full border-2 border-black/10 border-t-[#a35a14]" />
    </main>
  );
}
