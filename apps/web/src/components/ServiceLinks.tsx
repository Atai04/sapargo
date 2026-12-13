import Link from "next/link";
import { labels, routes } from "@/lib/services";
export function ServiceLinks({
  locale,
  hub = false,
}: {
  locale: keyof typeof labels;
  hub?: boolean;
}) {
  return (
    <nav
      aria-label={labels[locale][0]}
      className="mx-auto flex max-w-7xl flex-wrap justify-center gap-3 px-4 py-5"
    >
      {routes.map(
        (route, i) =>
          (hub ? i > 0 : i < 3) && (
            <Link
              key={route}
              prefetch={false}
              href={`/${locale}/${route}`}
              className="rounded-2xl border border-teal-300/30 bg-teal-900/30 px-5 py-3 font-semibold text-teal-200 hover:bg-teal-800"
            >
              {labels[locale][i]}
            </Link>
          ),
      )}
    </nav>
  );
}
