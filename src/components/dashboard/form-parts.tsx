// Building blocks shared by the app's forms (brand kit, products, create-ad wizard, presenter filters).

/** Classes for a native <select> that matches <Input> (phones get their own picker). */
export const nativeSelectClass =
  "h-10 w-full touch:h-11 rounded-lg border border-input bg-input/30 px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

/** Section with a heading; `as="fieldset"` for a group of choices. */
export function FormSection({
  title,
  description,
  as: Tag = "section",
  children,
}: {
  title: string;
  description?: string;
  as?: "section" | "fieldset";
  children: React.ReactNode;
}) {
  // A <legend> must be the fieldset's first child, so the heading isn't wrapped.
  const Heading = Tag === "fieldset" ? "legend" : "h2";
  return (
    <Tag className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <Heading className="float-left w-full font-heading text-base font-semibold">{title}</Heading>
      {description && (
        <p className="clear-left pt-1 text-sm text-muted-foreground">{description}</p>
      )}
      <div className="clear-left space-y-4 pt-4">{children}</div>
    </Tag>
  );
}

/** Message under a field; give the field aria-describedby={id}. */
export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  );
}
