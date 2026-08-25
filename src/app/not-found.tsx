import Link from "next/link";
import { AavarMark } from "@/components/brand/Logo";
import { drop } from "@/lib/brand";

export default function NotFound() {
  return (
    <div className="veil flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <AavarMark size={72} className="text-ash" />

      <p className="label mt-10 text-noor">404</p>
      <h1 className="display-sm mt-5 max-w-lg">This path doesn&rsquo;t lead anywhere.</h1>
      <p className="mt-5 max-w-sm text-sm leading-relaxed text-ash">
        The page is gone, or the piece retired when its allocation ran out. Neither comes back.
      </p>

      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Link href="/drop/001" className="btn btn-noor">
          See {drop.code}
        </Link>
        <Link href="/" className="btn btn-ghost">
          Back to the start
        </Link>
      </div>
    </div>
  );
}
