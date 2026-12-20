import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// On phones, tablets and touch screens (`touch:`) every size is at least 44px tall.
const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap transition-all duration-200 outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:not-aria-[haspopup]:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/30 motion-reduce:transition-none motion-reduce:active:scale-100 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // Primary: violet -> cyan gradient, glows on hover
        default: "bg-brand-gradient text-primary-foreground hover:glow-brand hover:brightness-110",
        // Glow: dark glass button with a gradient glow on hover (great for hero CTAs)
        glow: "glass text-foreground hover:bg-white/5 hover:glow-brand",
        secondary:
          "border-border-strong bg-surface-elevated text-foreground hover:bg-accent aria-expanded:bg-accent",
        outline:
          "border-border-strong bg-transparent text-foreground hover:bg-white/5 aria-expanded:bg-white/5",
        ghost:
          "text-muted-foreground hover:bg-white/5 hover:text-foreground aria-expanded:bg-white/5 aria-expanded:text-foreground",
        destructive:
          "bg-destructive/15 text-destructive hover:bg-destructive/25 focus-visible:ring-destructive/40",
        link: "text-brand-violet underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-10 gap-2 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3 touch:h-11",
        xs: "h-7 gap-1 rounded-md px-2.5 text-xs touch:h-11 touch:min-w-11 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-md px-3 text-[0.8rem] touch:h-11 touch:min-w-11 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-12 gap-2 rounded-xl px-6 text-base",
        icon: "size-10 touch:size-11",
        "icon-xs": "size-7 rounded-md touch:size-11 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 rounded-md touch:size-11",
        "icon-lg": "size-12 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
