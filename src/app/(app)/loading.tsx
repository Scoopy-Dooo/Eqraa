export default function Loading() {
  return (
    <div className="mt-6 grid gap-6 animate-pulse">
      <div className="h-8 w-48 rounded-xl bg-line" />
      <div className="h-14 rounded-2xl bg-line" />
      <div className="h-56 rounded-3xl bg-line" />
      <div className="h-32 rounded-2xl bg-line" />
    </div>
  );
}
