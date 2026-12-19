import Link from "next/link";
import { pageQuery } from "@/lib/admin-format";

/** Previous / Next links under an admin list. */
export function Pager({
  path,
  params,
  page,
  hasMore,
}: {
  path: string;
  params: Record<string, string | undefined>;
  page: number;
  hasMore: boolean;
}) {
  if (page === 0 && !hasMore) return null;
  const href = (to: number) => {
    const query = pageQuery(params, to);
    return query ? `${path}?${query}` : path;
  };
  return (
    <nav aria-label="Pages" className="mt-3 flex justify-between text-sm">
      {page > 0 ? (
        <Link href={href(page - 1)} className="text-muted-foreground hover:text-foreground">
          ← Newer
        </Link>
      ) : (
        <span />
      )}
      {hasMore && (
        <Link href={href(page + 1)} className="text-muted-foreground hover:text-foreground">
          Older →
        </Link>
      )}
    </nav>
  );
}
