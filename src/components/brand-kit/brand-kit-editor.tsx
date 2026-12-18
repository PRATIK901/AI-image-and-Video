"use client";

import { CheckIcon, LoaderCircleIcon, PipetteIcon, Trash2Icon } from "lucide-react";
import { useEffect, useId, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  brandKitDefaults,
  captionFonts,
  CTA_MAX_LENGTH,
  ctaPresets,
  endCardStyles,
  tones,
} from "@config/brand-kit";
import {
  removeKitLogo,
  saveBrandKit,
  saveKitLogo,
  type LogoVariant,
} from "@/app/(dashboard)/app/brand-kit/actions";
import { BrandKitPreview } from "@/components/brand-kit/brand-kit-preview";
import { captionFontClass } from "@/components/brand-kit/caption-fonts";
import { Uploader } from "@/components/dashboard/uploader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { endCardLook } from "@/lib/brand-kit";
import { paletteFromImage } from "@/lib/palette";
import { cn } from "@/lib/utils";
import {
  brandKitErrors,
  brandKitSchema,
  type BrandKitField,
  type BrandKitInput,
} from "@/lib/validation/brand-kit";

// The brand-kit form with a live phone preview. Logos save as soon as they are uploaded;
// everything else saves with "Save changes".

type ColorField = "primaryColor" | "secondaryColor" | "accentColor";
type Logos = { light: string | null; dark: string | null };

const colorFields: { field: ColorField; label: string; hint: string }[] = [
  { field: "primaryColor", label: "Main colour", hint: "End-card background, headings" },
  { field: "secondaryColor", label: "Second colour", hint: "Gradients and details" },
  { field: "accentColor", label: "Accent colour", hint: "Caption highlight and buttons" },
];

const logoSlots: { variant: LogoVariant; title: string; hint: string }[] = [
  {
    variant: "light",
    title: "Logo for light backgrounds",
    hint: "Usually your normal, dark-coloured logo.",
  },
  {
    variant: "dark",
    title: "Logo for dark backgrounds",
    hint: "A white or light version. Used on dark end cards.",
  },
];

const isHex = (value: string) => /^#[0-9a-fA-F]{6}$/.test(value);
const sameColors = (a: BrandKitInput, b: Pick<BrandKitInput, ColorField>) =>
  colorFields.every(({ field }) => a[field].toUpperCase() === b[field].toUpperCase());

/** Section with a heading; `as="fieldset"` for a group of radio choices. */
function Section({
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

/** A radio button that looks like a card (the real input stays for keyboards and screen readers). */
function ChoiceCard({
  name,
  value,
  checked,
  onChange,
  className,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      className={cn(
        "relative flex cursor-pointer flex-col gap-1 rounded-xl border border-border bg-white/[0.02] p-3 transition-colors hover:border-border-strong motion-reduce:transition-none",
        "has-[:checked]:border-brand-violet has-[:checked]:bg-brand-violet/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
        className,
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      {checked && (
        <CheckIcon aria-hidden className="absolute top-2.5 right-2.5 size-4 text-brand-violet" />
      )}
      {children}
    </label>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  );
}

export function BrandKitEditor({
  workspaceId,
  kitId,
  initial,
  initialLogos,
}: {
  workspaceId: string;
  kitId: string;
  initial: BrandKitInput;
  initialLogos: Logos;
}) {
  const formId = useId();
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<BrandKitField, string>>>({});
  const [logos, setLogos] = useState(initialLogos);
  // Colours found in the logo: null = not read yet, [] = couldn't read any
  const [palette, setPalette] = useState<string[] | null>(null);
  const [customCta, setCustomCta] = useState(
    !(ctaPresets as readonly string[]).includes(initial.ctaText),
  );
  const [saving, startSaving] = useTransition();
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);

  function set<K extends BrandKitField>(field: K, value: BrandKitInput[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  /** Puts the logo's top colours into the three colour slots, with an Undo button. */
  function applyPalette(colors: string[], message: string) {
    if (colors.length === 0) return;
    const before = {
      primaryColor: values.primaryColor,
      secondaryColor: values.secondaryColor,
      accentColor: values.accentColor,
    };
    setValues((current) => ({
      ...current,
      primaryColor: colors[0] ?? current.primaryColor,
      secondaryColor: colors[1] ?? current.secondaryColor,
      accentColor: colors[2] ?? current.accentColor,
    }));
    toast.success(message, {
      action: { label: "Undo", onClick: () => setValues((current) => ({ ...current, ...before })) },
    });
  }

  /** Reads the logo's colours. `autoApply`: fill the colour slots if they are still untouched. */
  async function readPalette(url: string, autoApply: boolean) {
    try {
      const colors = await paletteFromImage(url);
      setPalette(colors);
      if (!autoApply || colors.length === 0) return;
      if (sameColors(values, brandKitDefaults)) {
        applyPalette(colors, "Brand colours picked from your logo.");
      } else {
        toast.info(`Found ${colors.length} colours in your logo. Tap one to use it.`);
      }
    } catch {
      setPalette([]);
    }
  }

  // Read the colours of an existing logo once, to offer them as suggestions.
  const firstLogo = initialLogos.light ?? initialLogos.dark;
  useEffect(() => {
    if (!firstLogo) return;
    let active = true;
    paletteFromImage(firstLogo)
      .then((colors) => active && setPalette(colors))
      .catch(() => active && setPalette([]));
    return () => {
      active = false;
    };
  }, [firstLogo]);

  // Warn before leaving the page with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function removeLogo(variant: LogoVariant) {
    startSaving(async () => {
      const result = await removeKitLogo(kitId, variant);
      if (result?.error) toast.error(result.error);
      else setLogos((current) => ({ ...current, [variant]: null }));
    });
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    const parsed = brandKitSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(brandKitErrors(parsed.error));
      toast.error("Please fix the highlighted fields.");
      return;
    }
    startSaving(async () => {
      const result = await saveBrandKit(kitId, values);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      setSaved(values);
      toast.success("Brand kit saved.");
    });
  }

  const colors = {
    primary: isHex(values.primaryColor) ? values.primaryColor : saved.primaryColor,
    secondary: isHex(values.secondaryColor) ? values.secondaryColor : saved.secondaryColor,
    accent: isHex(values.accentColor) ? values.accentColor : saved.accentColor,
  };
  const ids = (field: BrandKitField) => ({
    input: `${formId}-${field}`,
    error: `${formId}-${field}-error`,
  });
  const errorProps = (field: BrandKitField) =>
    errors[field] ? { "aria-invalid": true as const, "aria-describedby": ids(field).error } : {};

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)] lg:items-start">
      {/* Live preview: on top on phones, a sticky column on large screens. */}
      <section
        aria-labelledby={`${formId}-preview`}
        className="space-y-3 lg:sticky lg:top-20 lg:order-last"
      >
        <h2 id={`${formId}-preview`} className="font-heading text-base font-semibold">
          Live preview
        </h2>
        <div className="mx-auto max-w-sm lg:max-w-none">
          <BrandKitPreview
            settings={{
              name: values.name || brandKitDefaults.name,
              colors,
              font: values.font,
              tone: values.tone,
              ctaText: values.ctaText,
              endCardStyle: values.endCardStyle,
              website: values.website,
              instagram: values.instagram,
              logos,
            }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          A sample frame stands in for your ad. Changes show here at once; save to keep them.
        </p>
      </section>

      <form onSubmit={save} noValidate className="min-w-0 space-y-4">
        <Section title="Name" description="Agencies: one kit per client brand.">
          <div className="space-y-1.5">
            <label htmlFor={ids("name").input} className="sr-only">
              Brand kit name
            </label>
            <Input
              id={ids("name").input}
              value={values.name}
              maxLength={80}
              autoComplete="off"
              onChange={(event) => set("name", event.target.value)}
              {...errorProps("name")}
            />
            <FieldError id={ids("name").error} message={errors.name} />
          </div>
        </Section>

        <Section
          title="Logos"
          description="PNG with a transparent background looks best. They save as soon as they upload."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {logoSlots.map(({ variant, title, hint }) => (
              <div key={variant} className="min-w-0 space-y-2">
                <div>
                  <h3 className="text-sm font-medium">{title}</h3>
                  <p className="text-xs text-muted-foreground">{hint}</p>
                </div>
                <Uploader
                  workspaceId={workspaceId}
                  kind="logo"
                  title="Upload logo"
                  currentUrl={logos[variant]}
                  onUploaded={async (file) => {
                    const result = await saveKitLogo(kitId, variant, file);
                    if (result?.error) return result;
                    setLogos((current) => ({ ...current, [variant]: file.publicUrl }));
                    void readPalette(file.publicUrl, true);
                  }}
                  className={cn(variant === "dark" && "[&_img]:bg-black")}
                />
                {logos[variant] && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={saving}
                    onClick={() => removeLogo(variant)}
                  >
                    <Trash2Icon aria-hidden />
                    Remove this logo
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Section>

        <Section
          title="Brand colours"
          description="Pick your own, or use the colours of your logo."
        >
          <div className="grid gap-4 sm:grid-cols-3">
            {colorFields.map(({ field, label, hint }) => (
              <div key={field} className="min-w-0 space-y-1.5">
                <label htmlFor={ids(field).input} className="text-sm font-medium">
                  {label}
                </label>
                <p className="text-xs text-muted-foreground">{hint}</p>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label={`${label}: colour picker`}
                    value={(isHex(values[field]) ? values[field] : saved[field]).toLowerCase()}
                    onChange={(event) => set(field, event.target.value.toUpperCase())}
                    className="size-10 shrink-0 cursor-pointer rounded-lg border border-border-strong bg-transparent p-0.5"
                  />
                  <Input
                    id={ids(field).input}
                    value={values[field]}
                    maxLength={7}
                    spellCheck={false}
                    autoComplete="off"
                    className="font-mono uppercase"
                    onChange={(event) => {
                      const typed = event.target.value.trim();
                      set(field, typed.startsWith("#") ? typed : `#${typed}`);
                    }}
                    {...errorProps(field)}
                  />
                </div>
                <FieldError id={ids(field).error} message={errors[field]} />
              </div>
            ))}
          </div>

          {palette && palette.length > 0 && (
            <div className="space-y-2 rounded-xl border border-border bg-white/[0.02] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-sm font-medium">
                  <PipetteIcon aria-hidden className="size-4 text-brand-cyan" />
                  Colours from your logo
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyPalette(palette, "Logo colours applied.")}
                >
                  Use these colours
                </Button>
              </div>
              <ul className="flex flex-wrap gap-2">
                {palette.map((color) => (
                  <li key={color}>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        aria-label={`Use ${color}`}
                        className="size-9 rounded-lg ring-1 ring-border-strong outline-none focus-visible:ring-3 focus-visible:ring-ring"
                        style={{ backgroundColor: color }}
                      />
                      <DropdownMenuContent align="start">
                        {colorFields.map(({ field, label }) => (
                          <DropdownMenuItem key={field} onClick={() => set(field, color)}>
                            Use as {label.toLowerCase()}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {palette?.length === 0 && (
            <p className="text-xs text-muted-foreground">
              Couldn&apos;t read colours from the logo. Pick them above instead.
            </p>
          )}
        </Section>

        <Section
          as="fieldset"
          title="Caption font"
          description="Used for captions and the end card."
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {captionFonts.map((font) => (
              <ChoiceCard
                key={font.id}
                name="font"
                value={font.id}
                checked={values.font === font.id}
                onChange={() => set("font", font.id)}
              >
                <span
                  aria-hidden
                  className={cn(captionFontClass[font.id], "text-2xl leading-none")}
                >
                  Aa
                </span>
                <span className="text-sm font-medium">{font.name}</span>
                <span className="text-xs text-muted-foreground">{font.note}</span>
                {font.hindi && (
                  <Badge variant="outline" className="mt-1 w-fit">
                    Hindi too
                  </Badge>
                )}
              </ChoiceCard>
            ))}
          </div>
        </Section>

        <Section
          as="fieldset"
          title="Tone of voice"
          description="How your scripts and captions sound."
        >
          <div className="grid gap-2 sm:grid-cols-2">
            {tones.map((tone) => (
              <ChoiceCard
                key={tone.id}
                name="tone"
                value={tone.id}
                checked={values.tone === tone.id}
                onChange={() => set("tone", tone.id)}
              >
                <span className="text-sm font-medium">{tone.name}</span>
                <span className="text-xs text-muted-foreground">{tone.description}</span>
              </ChoiceCard>
            ))}
          </div>
        </Section>

        <Section
          as="fieldset"
          title="Call to action"
          description="The button text on your end card."
        >
          <div className="flex flex-wrap gap-2">
            {ctaPresets.map((preset) => (
              <ChoiceCard
                key={preset}
                name="cta"
                value={preset}
                checked={!customCta && values.ctaText === preset}
                onChange={() => {
                  setCustomCta(false);
                  set("ctaText", preset);
                }}
                className="py-2 pr-8"
              >
                <span className="text-sm font-medium">{preset}</span>
              </ChoiceCard>
            ))}
            <ChoiceCard
              name="cta"
              value="custom"
              checked={customCta}
              onChange={() => setCustomCta(true)}
              className="py-2 pr-8"
            >
              <span className="text-sm font-medium">Custom…</span>
            </ChoiceCard>
          </div>
          {customCta && (
            <div className="space-y-1.5">
              <label htmlFor={ids("ctaText").input} className="text-sm font-medium">
                Your button text
              </label>
              <Input
                id={ids("ctaText").input}
                value={values.ctaText}
                maxLength={CTA_MAX_LENGTH}
                placeholder="e.g. Grab yours at 20% off"
                onChange={(event) => set("ctaText", event.target.value)}
                {...errorProps("ctaText")}
              />
              <FieldError id={ids("ctaText").error} message={errors.ctaText} />
            </div>
          )}
        </Section>

        <Section
          as="fieldset"
          title="End card style"
          description="The last few seconds of every ad."
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {endCardStyles.map((style) => {
              const look = endCardLook(style.id, colors);
              return (
                <ChoiceCard
                  key={style.id}
                  name="endCardStyle"
                  value={style.id}
                  checked={values.endCardStyle === style.id}
                  onChange={() => set("endCardStyle", style.id)}
                >
                  <span
                    aria-hidden
                    className="mb-1 grid aspect-[9/12] place-items-center rounded-lg ring-1 ring-border"
                    style={{ background: look.background }}
                  >
                    <span
                      className="h-2.5 w-3/5 rounded-full"
                      style={{ backgroundColor: look.buttonBackground }}
                    />
                  </span>
                  <span className="text-sm font-medium">{style.name}</span>
                  <span className="text-xs text-muted-foreground">{style.description}</span>
                </ChoiceCard>
              );
            })}
          </div>
        </Section>

        <Section title="Website and Instagram" description="Shown on the end card. Both optional.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor={ids("website").input} className="text-sm font-medium">
                Website
              </label>
              <Input
                id={ids("website").input}
                value={values.website}
                inputMode="url"
                autoComplete="url"
                placeholder="glowlabs.in"
                onChange={(event) => set("website", event.target.value)}
                {...errorProps("website")}
              />
              <FieldError id={ids("website").error} message={errors.website} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor={ids("instagram").input} className="text-sm font-medium">
                Instagram handle
              </label>
              <div className="relative">
                <span
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
                >
                  @
                </span>
                <Input
                  id={ids("instagram").input}
                  value={values.instagram}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="glowlabs"
                  className="pl-7"
                  onChange={(event) => set("instagram", event.target.value)}
                  {...errorProps("instagram")}
                />
              </div>
              <FieldError id={ids("instagram").error} message={errors.instagram} />
            </div>
          </div>
        </Section>

        {/* Save bar: stays in view above the phone tab bar while scrolling. */}
        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 flex items-center justify-between gap-3 rounded-2xl border border-border-strong bg-background/85 p-3 backdrop-blur-xl lg:bottom-4">
          <p role="status" className="text-sm text-muted-foreground">
            {saving ? "Saving…" : dirty ? "You have unsaved changes." : "All changes saved."}
          </p>
          <Button type="submit" disabled={saving || !dirty}>
            {saving && (
              <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
            )}
            Save changes
          </Button>
        </div>
      </form>
    </div>
  );
}
