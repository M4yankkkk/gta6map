import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";

export function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#060911] px-6 text-center">
      <Compass className="h-10 w-10 text-[#2dd4bf]" />
      <h1 className="mt-4 font-display text-3xl font-bold uppercase tracking-wider text-white">
        Sector Not Found
      </h1>
      <p className="mt-2 max-w-sm text-sm text-slate-400">
        The requested route does not exist on SHERLOCKED 3.0.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-[#ff4f8b] px-5 text-sm font-semibold text-white hover:bg-[#ff669b]"
      >
        <ArrowLeft className="h-4 w-4" />
        Return to Atlas
      </Link>
    </main>
  );
}

