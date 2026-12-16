import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap transition-all focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-brand-gradient text-primary-foreground",
        secondary: "border-border-strong bg-surface-elevated text-foreground",
        outline: "border-border-strong text-foreground",
        destructive: "bg-danger/15 text-danger",
        // Quality tiers (see CLAUDE.md "What we sell")
        fast: "border-brand-cyan/30 bg-brand-cyan/10 text-brand-cyan",
        hd: "border-brand-violet/30 bg-brand-violet/15 text-brand-violet",
        premium:
          "bg-brand-gradient text-primary-foreground shadow-[0_0_16px_-4px_var(--brand-violet)]",
        new: "border-success/30 bg-success/10 text-success",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props,
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  });
}

export { Badge, badgeVariants };
