import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Loading placeholders with the same boxes, gaps and columns as the real content, so nothing
// jumps when it arrives. When you change a page's layout, change its skeleton here too.

const times = (count: number) => Array.from({ length: count }, (_, index) => index);

/** Says "Loading" once to screen readers; the grey boxes themselves stay silent. */
function Loading({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">Loading…</span>
      {children}
    </div>
  );
}

/** A line of text: give it the text's line height and a width. */
const Line = ({ className }: { className?: string }) => (
  <Skeleton className={cn("h-4 rounded", className)} />
);

const panel = "rounded-2xl border border-border bg-surface";

// ---------- generic ----------

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <Loading className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {times(count).map((index) => (
        <div key={index} className="space-y-2 rounded-2xl glass p-4">
          <Line className="h-3 w-2/3" />
          <Line className="h-7 w-1/2" />
          <Line className="h-3 w-full" />
        </div>
      ))}
    </Loading>
  );
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <Loading className={cn("divide-y divide-border", panel)}>
      {times(rows).map((index) => (
        <div key={index} className="flex items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <Line className="w-1/2" />
            <Line className="h-3 w-1/3" />
          </div>
          <Line className="w-16" />
        </div>
      ))}
    </Loading>
  );
}

export function PanelSkeleton({ className = "h-48" }: { className?: string }) {
  return (
    <Loading>
      <Skeleton className={cn("rounded-2xl", className)} />
    </Loading>
  );
}

// ---------- pieces used on several pages ----------

/** Poster + name + two small lines (LibraryCard, AdCard). */
function AdCardSkeleton() {
  return (
    <div className={cn("overflow-hidden", panel)}>
      <Skeleton className="aspect-[9/16] rounded-none" />
      <div className="space-y-2 p-3">
        <Line className="w-3/4" />
        <Line className="h-3 w-1/2" />
        <Line className="h-3 w-full" />
      </div>
    </div>
  );
}

/** Template card: 4:5 preview, name, text, chips. */
function TemplateCardSkeleton() {
  return (
    <div className={cn("overflow-hidden", panel)}>
      <Skeleton className="aspect-[4/5] rounded-none" />
      <div className="p-4">
        <Line className="h-6 w-2/3" />
        <Line className="mt-1 h-3 w-1/3" />
        <Line className="mt-3 w-full" />
        <Line className="mt-1.5 w-4/5" />
        <div className="mt-4 flex flex-wrap gap-1.5">
          {["w-32", "w-16", "w-24", "w-28", "w-full"].map((width) => (
            <Skeleton key={width} className={cn("h-[1.4rem] rounded-full", width)} />
          ))}
        </div>
        <Line className="mt-14 h-5 w-28" />
      </div>
    </div>
  );
}

const templateGrid = "grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

/** A label with a field under it. */
const FieldSkeleton = ({ className }: { className?: string }) => (
  <div className={cn("space-y-1.5", className)}>
    <Line className="h-3 w-16" />
    <Skeleton className="h-10 rounded-lg touch:h-11" />
  </div>
);

// ---------- home ----------

export function HomeHeaderSkeleton() {
  return (
    <Loading className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-2">
        <Line className="w-32" />
        <Line className="h-8 w-64 sm:h-9 sm:w-80" />
      </div>
      <Skeleton className="h-12 w-36 rounded-xl" />
    </Loading>
  );
}

export function PasteLinkSkeleton() {
  return (
    <Loading>
      <Line className="mb-2 h-5 w-52" />
      <Skeleton className="h-32 rounded-2xl sm:h-16" />
    </Loading>
  );
}

export function RecentAdsSkeleton() {
  return (
    <Loading>
      <Line className="mb-3 h-7 w-28" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {times(4).map((index) => (
          <AdCardSkeleton key={index} />
        ))}
      </div>
    </Loading>
  );
}

const barHeights = [35, 60, 20, 80, 45, 70, 30, 55, 90, 40, 65, 25, 75, 50];

export function UsageSkeleton() {
  return (
    <Loading className="flex h-full flex-col rounded-2xl glass p-5">
      <Line className="w-44" />
      <Line className="mt-2 h-9 w-24" />
      <Line className="mt-1 h-3 w-28" />
      <div className="mt-5 flex h-28 items-end gap-0.5">
        {barHeights.map((height, index) => (
          <Skeleton
            key={index}
            className="flex-1 rounded-b-none"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
    </Loading>
  );
}

export function TemplateRowSkeleton() {
  return (
    <Loading>
      <Line className="h-7 w-60" />
      <Skeleton className="mt-3 mb-3 ml-auto h-8 w-32 touch:h-11" />
      <div className={templateGrid}>
        {times(4).map((index) => (
          <TemplateCardSkeleton key={index} />
        ))}
      </div>
    </Loading>
  );
}

// ---------- ads ----------

/** /app/ads: search, five filters, the count and the cards. */
export function LibrarySkeleton() {
  return (
    <Loading className="space-y-5">
      <div className="space-y-3">
        <Skeleton className="h-10 rounded-lg touch:h-11" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {times(5).map((index) => (
            <FieldSkeleton key={index} />
          ))}
        </div>
        <Line className="h-5 w-16" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {times(8).map((index) => (
          <AdCardSkeleton key={index} />
        ))}
      </div>
    </Loading>
  );
}

/** /app/ads/<id>: name, buttons, the player and the version cards. */
export function AdSkeleton() {
  return (
    <Loading className="space-y-6">
      <div className="space-y-4">
        <div className="space-y-2">
          <Line className="h-9 w-2/3 max-w-md" />
          <Line className="w-full max-w-lg" />
        </div>
        <div className="flex flex-wrap gap-2">
          {["w-36", "w-24", "w-26", "w-22"].map((width) => (
            <Skeleton key={width} className={cn("h-8 touch:h-11", width)} />
          ))}
        </div>
      </div>
      <div className="space-y-4">
        <div className="flex justify-between">
          <Line className="h-5 w-24" />
          <Line className="h-5 w-28" />
        </div>
        <div className="grid place-items-center rounded-2xl border border-border bg-black/40 p-2 sm:p-4">
          <Skeleton className="aspect-[9/16] w-[min(100%,calc(70dvh*9/16))] rounded-xl" />
        </div>
        <Line className="w-3/4 max-w-md" />
        <Skeleton className="h-10 w-40 rounded-xl touch:h-11" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {times(3).map((index) => (
            <div key={index} className={cn("space-y-3 p-4", panel)}>
              <Skeleton className="aspect-[9/16] max-h-72 w-full rounded-xl" />
              <Line className="h-5 w-1/2" />
              {times(4).map((step) => (
                <div key={step} className="flex items-center gap-2.5">
                  <Skeleton className="size-6 rounded-full" />
                  <Line className="w-1/2" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </Loading>
  );
}

// ---------- create ad ----------

/** /app/create: progress bar, seven steps, the product step and the bottom bar. */
export function WizardSkeleton() {
  return (
    <Loading className="space-y-6">
      <div className="space-y-3">
        <Skeleton className="h-1.5 rounded-full" />
        <div className="grid grid-cols-7 gap-1">
          {times(7).map((index) => (
            <div key={index} className="flex flex-col items-center gap-1 p-1">
              <Skeleton className="size-7 rounded-full" />
              <Line className="hidden h-3 w-12 sm:block" />
            </div>
          ))}
        </div>
        <Line className="h-5 w-20" />
      </div>
      <div className="space-y-5">
        <Line className="h-8 w-36 sm:h-9" />
        <Skeleton className="h-36 rounded-2xl sm:h-[4.75rem]" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {times(4).map((index) => (
            <div key={index} className={cn("overflow-hidden", panel)}>
              <Skeleton className="aspect-square rounded-none" />
              <div className="space-y-2 p-3">
                <Line className="w-3/4" />
                <Line className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <Skeleton className="h-[4.6rem] rounded-2xl" />
    </Loading>
  );
}

// ---------- products ----------

/** /app/products: cards with a photo and three lines of text. */
export function ProductListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <Loading className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {times(count).map((index) => (
        <div key={index} className={cn("flex gap-4 p-3", panel)}>
          <Skeleton className="size-20 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2 py-1">
            <Line className="h-5 w-4/5" />
            <Line className="w-1/2" />
            <Line className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </Loading>
  );
}

/** /app/products/<id>: title, buttons, photos and form sections. */
export function ProductSkeleton() {
  return (
    <Loading className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Line className="h-9 w-64 sm:w-80" />
          <Line className="w-36" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-20 touch:h-11" />
          <Skeleton className="h-8 w-32 touch:h-11" />
        </div>
      </div>
      <div className="space-y-4">
        <div className={cn("space-y-4 p-4 sm:p-5", panel)}>
          <Line className="h-6 w-20" />
          <Line className="w-3/4" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {times(4).map((index) => (
              <Skeleton key={index} className="aspect-square rounded-xl" />
            ))}
          </div>
        </div>
        <div className={cn("space-y-4 p-4 sm:p-5", panel)}>
          <Line className="h-6 w-20" />
          <div className="grid gap-4 sm:grid-cols-2">
            {times(4).map((index) => (
              <FieldSkeleton key={index} />
            ))}
          </div>
        </div>
      </div>
    </Loading>
  );
}

// ---------- presenters ----------

/** /app/presenters: six filters, the count and five columns of portraits. */
export function PresentersSkeleton() {
  return (
    <Loading className="space-y-4">
      <div className={cn("grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 sm:p-4 lg:grid-cols-6", panel)}>
        {times(6).map((index) => (
          <FieldSkeleton key={index} />
        ))}
      </div>
      <Line className="h-5 w-44" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
        {times(10).map((index) => (
          <Skeleton key={index} className="aspect-[9/16] rounded-2xl" />
        ))}
      </div>
    </Loading>
  );
}

// ---------- brand kit ----------

/** /app/brand-kit: kit tabs, form sections and the two-phone preview. */
export function BrandKitSkeleton() {
  return (
    <Loading className="space-y-5">
      <div className="flex items-start gap-2">
        <div className="flex flex-1 gap-2">
          <Skeleton className="h-9 w-32 rounded-full touch:h-11" />
          <Skeleton className="h-9 w-28 rounded-full touch:h-11" />
        </div>
        <Skeleton className="h-10 w-36 touch:h-11" />
      </div>
      <Line className="h-5 w-80 max-w-full" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)]">
        <div className="grid grid-cols-2 gap-3 self-start lg:order-last">
          <Skeleton className="aspect-[9/16] rounded-[1.6rem]" />
          <Skeleton className="aspect-[9/16] rounded-[1.6rem]" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      </div>
    </Loading>
  );
}

// ---------- image studio ----------

/** /app/images: the "Make product images" form and the gallery. */
export function ImageStudioSkeleton() {
  return (
    <Loading className="space-y-8">
      <div className="space-y-5 rounded-2xl glass p-4 sm:p-6">
        <div className="space-y-2">
          <Line className="h-6 w-48" />
          <Line className="w-full max-w-md" />
        </div>
        <FieldSkeleton />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {times(8).map((index) => (
            <Skeleton key={index} className="h-[4.5rem] rounded-xl" />
          ))}
        </div>
        <div className="flex gap-2">
          {times(3).map((index) => (
            <Skeleton key={index} className="h-9 w-24 rounded-full touch:h-11" />
          ))}
        </div>
        <Skeleton className="h-16 rounded-lg" />
        <div className="flex justify-between">
          <Line className="w-36 self-center" />
          <Skeleton className="h-10 w-36 touch:h-11" />
        </div>
      </div>
      <div className="space-y-4">
        <div className="flex flex-wrap justify-between gap-3">
          <Line className="h-7 w-20" />
          <div className="flex gap-1.5">
            {times(4).map((index) => (
              <Skeleton key={index} className="h-9 w-16 rounded-full touch:h-11" />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {times(8).map((index) => (
            <div key={index} className={cn("overflow-hidden", panel)}>
              <Skeleton className="aspect-square rounded-none" />
              <div className="space-y-2 p-3">
                <Line className="w-2/3" />
                <Line className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Loading>
  );
}

/** /app/images/<id>: the picture and the panel with its fields. */
export function CreativeSkeleton() {
  return (
    <Loading className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <Skeleton className="mx-auto aspect-square w-full max-w-xl rounded-2xl" />
      <div className="space-y-4">
        {times(5).map((index) => (
          <FieldSkeleton key={index} />
        ))}
        <Skeleton className="h-10 touch:h-11" />
      </div>
    </Loading>
  );
}

// ---------- templates ----------

export function TemplatesSkeleton() {
  return (
    <Loading className="space-y-3">
      <Line className="h-7 w-36" />
      <Skeleton className="ml-auto h-8 w-32 touch:h-11" />
      <div className={templateGrid}>
        {times(8).map((index) => (
          <TemplateCardSkeleton key={index} />
        ))}
      </div>
    </Loading>
  );
}

// ---------- billing ----------

export function InviteCodeSkeleton() {
  return (
    <Loading className="space-y-2">
      <div className="flex gap-2">
        <Skeleton className="h-10 max-w-xs flex-1 rounded-lg touch:h-11" />
        <Skeleton className="h-10 w-28 rounded-lg touch:h-11" />
      </div>
      <Line className="h-3 w-2/3" />
    </Loading>
  );
}

export function BalanceSkeleton() {
  return (
    <Loading className="grid gap-4 md:grid-cols-2">
      {times(2).map((index) => (
        <div key={index} className="rounded-2xl glass p-6">
          <Line className="h-5 w-28" />
          <Line className="mt-2 h-10 w-36" />
          <Line className="mt-2 w-3/4" />
        </div>
      ))}
    </Loading>
  );
}

export function PlansSkeleton() {
  return (
    <Loading className="space-y-8">
      <div className="grid gap-4 md:grid-cols-3">
        {times(3).map((index) => (
          <div key={index} className={cn("space-y-3 p-5", panel)}>
            <Line className="h-6 w-24" />
            <Line className="h-9 w-32" />
            <Line className="w-full" />
            <Line className="h-10 w-full" />
            <Skeleton className="h-10 touch:h-11" />
          </div>
        ))}
      </div>
      <div>
        <Line className="h-6 w-28" />
        <Line className="mt-1 mb-4 w-full max-w-md" />
        <div className="grid gap-3 sm:grid-cols-3">
          {times(3).map((index) => (
            <div key={index} className={cn("space-y-3 p-4", panel)}>
              <Line className="h-7 w-32" />
              <Line className="w-40" />
              <Skeleton className="h-10 touch:h-11" />
            </div>
          ))}
        </div>
      </div>
    </Loading>
  );
}

/** Credit history: the filters and the Date / What / Credits table. */
export function HistorySkeleton() {
  return (
    <Loading className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:max-w-md">
        <FieldSkeleton />
        <FieldSkeleton />
      </div>
      <div className={cn("divide-y divide-border", panel)}>
        {times(5).map((index) => (
          <div key={index} className="flex items-center gap-8 px-4 py-3">
            <Line className="h-5 w-24" />
            <Line className="h-5 w-1/3" />
            <Line className="ml-auto h-5 w-12" />
          </div>
        ))}
      </div>
    </Loading>
  );
}

// ---------- settings ----------

export function SettingsSkeleton() {
  return (
    <Loading className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {[2, 3].map((rows) => (
        <div key={rows} className="rounded-2xl glass p-6">
          <Line className="h-7 w-32" />
          <div className="mt-2 divide-y divide-border">
            {times(rows).map((index) => (
              <div key={index} className="flex justify-between py-3">
                <Line className="h-5 w-20" />
                <Line className="h-5 w-32" />
              </div>
            ))}
          </div>
          <Skeleton className="mt-4 h-10 w-32 touch:h-11" />
        </div>
      ))}
      <div className="rounded-2xl glass p-6 md:col-span-2">
        <Line className="h-7 w-44" />
        <Line className="mt-1 w-2/3" />
        {times(3).map((index) => (
          <div key={index} className="flex items-center justify-between gap-4 py-3">
            <div className="flex-1 space-y-1.5">
              <Line className="w-32" />
              <Line className="w-2/3" />
            </div>
            <Skeleton className="h-6 w-11 rounded-full" />
          </div>
        ))}
      </div>
      {/* "Your data": download + delete */}
      <div className="rounded-2xl glass p-6 md:col-span-2">
        <Line className="h-7 w-28" />
        <Line className="mt-1 w-2/3" />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {[0, 1].map((index) => (
            <div key={index} className="space-y-3">
              <Line className="w-full" />
              <Skeleton className="h-9 w-44 touch:h-11" />
            </div>
          ))}
        </div>
      </div>
    </Loading>
  );
}

// ---------- /app/referrals ----------

export function ReferralsSkeleton() {
  return (
    <Loading className="space-y-8">
      <div className="rounded-2xl glass p-6">
        <Line className="h-7 w-28" />
        <Line className="mt-2 mb-4 w-2/3" />
        <Skeleton className="h-10 w-full rounded-lg touch:h-11" />
        <div className="mt-3 flex gap-2">
          <Skeleton className="h-10 w-32 rounded-lg max-sm:flex-1 touch:h-11" />
          <Skeleton className="h-10 w-44 rounded-lg max-sm:flex-1 touch:h-11" />
        </div>
      </div>
      {[0, 1].map((section) => (
        <div key={section}>
          <Line className="h-6 w-40" />
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {times(3).map((index) => (
              <Skeleton key={index} className="h-20 rounded-2xl" />
            ))}
          </div>
        </div>
      ))}
    </Loading>
  );
}
