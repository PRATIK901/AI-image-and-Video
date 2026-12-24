"use client";

import { currencyForCountry, formatPrice, siteConfig } from "@config/site";
import {
  ChevronDownIcon,
  DownloadIcon,
  InfoIcon,
  Loader2Icon,
  PlayIcon,
  SparklesIcon,
  Trash2Icon,
  ZapIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AnimatedGradient } from "@/components/motion/animated-gradient";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { FadeIn } from "@/components/motion/fade-in";
import { GlowCursor } from "@/components/motion/glow-cursor";
import { StaggerChildren, StaggerItem } from "@/components/motion/stagger-children";
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { confetti } from "@/lib/confetti";

// Colour swatches. Class names are written out in full so Tailwind can find them.
const colours = [
  { name: "background", className: "bg-background", value: "#07070A" },
  { name: "surface", className: "bg-surface", value: "#0E0E13" },
  { name: "surface-elevated", className: "bg-surface-elevated", value: "#16161D" },
  { name: "border", className: "bg-border", value: "white 8%" },
  { name: "border-strong", className: "bg-border-strong", value: "white 14%" },
  { name: "foreground", className: "bg-foreground", value: "#F4F4F6" },
  { name: "muted-foreground", className: "bg-muted-foreground", value: "#A1A1AE" },
  { name: "brand-violet", className: "bg-brand-violet", value: "#9B6BFF" },
  { name: "brand-cyan", className: "bg-brand-cyan", value: "#22D3EE" },
  { name: "brand-gradient", className: "bg-brand-gradient", value: "violet → cyan" },
  { name: "success", className: "bg-success", value: "#22C55E" },
  { name: "warning", className: "bg-warning", value: "#F59E0B" },
  { name: "danger", className: "bg-danger", value: "#FB7185" },
];

const languages = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
  { value: "hinglish", label: "Hinglish" },
];

/** card-hover + card-zoom, <AnimatedNumber>, confetti() and <Kbd>. */
function MicroInteractions() {
  const [credits, setCredits] = useState(600);
  return (
    <div className="grid items-start gap-4 sm:grid-cols-3">
      <div className="group card-hover overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="h-24 card-zoom bg-brand-gradient" />
        <p className="p-4 text-sm">card-hover + card-zoom</p>
      </div>
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4">
        <p className="font-heading text-3xl font-bold">
          <AnimatedNumber value={credits} />
        </p>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setCredits(credits - 200)}>
            −200
          </Button>
          <Button size="sm" variant="outline" onClick={() => setCredits(credits + 2000)}>
            +2,000
          </Button>
        </div>
      </div>
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4">
        <Button size="sm" onClick={confetti}>
          Confetti
        </Button>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Kbd keys={["mod", "K"]} /> &lt;Kbd&gt;
        </p>
      </div>
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-5 border-t border-border py-10">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function DesignShowcase() {
  return (
    <main className="flex-1">
      {/* Hero demo: animated gradient + glow cursor */}
      <section className="relative isolate overflow-hidden px-4 pt-20 pb-16 sm:pt-28">
        <AnimatedGradient />
        <GlowCursor />
        <div className="mx-auto max-w-5xl space-y-6 text-center">
          <Badge variant="new">
            <SparklesIcon data-icon="inline-start" />
            Design system
          </Badge>
          <h1 className="text-4xl font-bold sm:text-6xl">
            {siteConfig.name}
            <span className="block text-brand-gradient">{siteConfig.tagline}</span>
          </h1>
          <p className="mx-auto max-w-xl text-muted-foreground">
            Every colour, font, component and animation in one place. Move your mouse over this area
            to see the glow cursor.
          </p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Button size="lg">
              <SparklesIcon data-icon="inline-start" />
              Create your first ad
            </Button>
            <Button size="lg" variant="glow">
              <PlayIcon data-icon="inline-start" />
              Watch examples
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 pb-24">
        <Section title="Colours" description="CSS variables in src/app/globals.css">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {colours.map((colour) => (
              <div key={colour.name} className="overflow-hidden rounded-xl ring-1 ring-border">
                <div className={`h-16 ${colour.className}`} />
                <div className="bg-surface px-3 py-2">
                  <p className="text-sm font-medium">{colour.name}</p>
                  <p className="text-xs text-muted-foreground">{colour.value}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Typography" description="Space Grotesk for headings, Inter for body text">
          <div className="space-y-3">
            <h1 className="text-5xl font-bold">Heading 1</h1>
            <h2 className="text-4xl font-bold">Heading 2</h2>
            <h3 className="text-2xl font-semibold">Heading 3</h3>
            <h4 className="text-xl font-semibold">Heading 4</h4>
            <p className="max-w-prose">
              Body text in Inter. Paste a product link, pick an AI presenter, a language and a hook
              style, and get ready-to-run vertical ads.
            </p>
            <p className="text-sm text-muted-foreground">Muted text for hints and captions.</p>
            <p className="text-brand-gradient text-3xl font-bold">Gradient text</p>
          </div>
        </Section>

        <Section
          title="Buttons"
          description="default (primary gradient), glow, secondary, outline, ghost, destructive, link"
        >
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary</Button>
            <Button variant="glow">Glow</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">
              <Trash2Icon data-icon="inline-start" />
              Delete
            </Button>
            <Button variant="link">Link</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="xs">Extra small</Button>
            <Button size="sm">Small</Button>
            <Button>Default</Button>
            <Button size="lg">Large</Button>
            <Button size="icon" aria-label="Download">
              <DownloadIcon />
            </Button>
            <Button disabled>
              <Loader2Icon
                data-icon="inline-start"
                className="animate-spin motion-reduce:animate-none"
              />
              Generating…
            </Button>
          </div>
        </Section>

        <Section title="Badges" description="Quality tiers and status">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="fast">
              <ZapIcon data-icon="inline-start" />
              Fast
            </Badge>
            <Badge variant="hd">HD</Badge>
            <Badge variant="premium">Premium</Badge>
            <Badge variant="new">New</Badge>
            <Badge>Default</Badge>
            <Badge variant="secondary">Secondary</Badge>
            <Badge variant="outline">Outline</Badge>
            <Badge variant="destructive">Failed</Badge>
          </div>
        </Section>

        <Section title="Cards" description="Glass effect">
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Diwali sale ad</CardTitle>
                <CardDescription>9:16 · Hinglish · 20s</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="aspect-video rounded-lg bg-brand-gradient opacity-30" />
              </CardContent>
              <CardFooter className="justify-between">
                <Badge variant="hd">HD</Badge>
                <Button size="sm" variant="secondary">
                  <DownloadIcon data-icon="inline-start" />
                  Download
                </Button>
              </CardFooter>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Loading state</CardTitle>
                <CardDescription>Skeletons while content loads</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Skeleton className="aspect-video w-full" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
              </CardContent>
            </Card>
          </div>
        </Section>

        <Section title="Form controls">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="product-url" className="text-sm font-medium">
                Product link
              </label>
              <Input id="product-url" type="url" placeholder="https://yourstore.in/product" />
            </div>
            <div className="space-y-2">
              <span className="text-sm font-medium" id="language-label">
                Language
              </span>
              <Select items={languages} defaultValue="hinglish">
                <SelectTrigger className="w-full" aria-labelledby="language-label">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {languages.map((language) => (
                    <SelectItem key={language.value} value={language.value}>
                      {language.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <label htmlFor="notes" className="text-sm font-medium">
                Notes for the script
              </label>
              <Textarea id="notes" placeholder="Key benefits, offer, target audience…" />
            </div>
            <label className="flex items-center gap-3 text-sm font-medium">
              <Switch defaultChecked />
              Burn in captions
            </label>
            <div className="space-y-3">
              <p className="text-sm font-medium">Ad length</p>
              <Slider
                defaultValue={[20]}
                min={15}
                max={30}
                step={5}
                thumbLabel="Ad length in seconds"
              />
            </div>
          </div>
        </Section>

        <Section title="Tabs">
          <Tabs defaultValue="vertical">
            <TabsList>
              <TabsTrigger value="vertical">9:16</TabsTrigger>
              <TabsTrigger value="portrait">4:5</TabsTrigger>
              <TabsTrigger value="square">1:1</TabsTrigger>
            </TabsList>
            <TabsContent value="vertical" className="text-muted-foreground">
              Vertical: Reels, Shorts, Stories.
            </TabsContent>
            <TabsContent value="portrait" className="text-muted-foreground">
              Portrait: Instagram and Facebook feed.
            </TabsContent>
            <TabsContent value="square" className="text-muted-foreground">
              Square: works everywhere.
            </TabsContent>
          </Tabs>
        </Section>

        <Section title="Overlays" description="Dialog, dropdown menu, tooltip and toast">
          <div className="flex flex-wrap items-center gap-3">
            <Dialog>
              <DialogTrigger render={<Button variant="secondary" />}>Open dialog</DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Generate 3 hook variations?</DialogTitle>
                  <DialogDescription>
                    Each variation gets a new first 5 seconds for A/B testing.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
                  <DialogClose render={<Button />}>Generate</DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="secondary" />}>
                Ad actions
                <ChevronDownIcon data-icon="inline-end" />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Ad actions</DropdownMenuLabel>
                  <DropdownMenuItem>Duplicate</DropdownMenuItem>
                  <DropdownMenuItem>Translate to Hindi</DropdownMenuItem>
                  <DropdownMenuItem>Download MP4</DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Tooltip>
              <TooltipTrigger
                render={<Button variant="ghost" size="icon" aria-label="What is a hook?" />}
              >
                <InfoIcon />
              </TooltipTrigger>
              <TooltipContent>The first 3–5 seconds that stop the scroll.</TooltipContent>
            </Tooltip>

            <Button
              variant="outline"
              onClick={() =>
                toast.success("Your ad is ready", { description: "Diwali sale · 9:16 · 20s" })
              }
            >
              Success toast
            </Button>
            <Button
              variant="outline"
              onClick={() => toast.error("Generation failed. Credits refunded.")}
            >
              Error toast
            </Button>
          </div>
        </Section>

        <Section title="Progress, avatars and skeletons">
          <div className="grid gap-6 sm:grid-cols-2">
            <Progress value={64}>
              <ProgressLabel>Rendering your ad</ProgressLabel>
              <ProgressValue />
            </Progress>
            <div className="flex items-center gap-4">
              <Avatar size="lg">
                <AvatarFallback>PS</AvatarFallback>
              </Avatar>
              <AvatarGroup>
                <Avatar>
                  <AvatarFallback>AK</AvatarFallback>
                </Avatar>
                <Avatar>
                  <AvatarFallback>RM</AvatarFallback>
                </Avatar>
                <Avatar>
                  <AvatarFallback>NJ</AvatarFallback>
                </Avatar>
              </AvatarGroup>
            </div>
          </div>
        </Section>

        <Section title="Motion" description="Scroll down to see these animate in (once)">
          <FadeIn>
            <p className="text-lg">This paragraph uses &lt;FadeIn&gt;.</p>
          </FadeIn>
          <StaggerChildren className="grid gap-4 sm:grid-cols-3">
            {["Standard", "HD", "Premium"].map((tier) => (
              <StaggerItem key={tier}>
                <Card size="sm">
                  <CardHeader>
                    <CardTitle>{tier}</CardTitle>
                    <CardDescription>Revealed by &lt;StaggerChildren&gt;</CardDescription>
                  </CardHeader>
                </Card>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </Section>

        <Section
          title="Micro-interactions"
          description="Hover the card, change the number, press the button. Reduced motion turns the movement off."
        >
          <MicroInteractions />
        </Section>

        <Section title="Site config" description="config/site.ts">
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]">
            <dt className="text-muted-foreground">Name</dt>
            <dd>{siteConfig.name}</dd>
            <dt className="text-muted-foreground">Tagline</dt>
            <dd>{siteConfig.tagline}</dd>
            <dt className="text-muted-foreground">Support email</dt>
            <dd>
              <a
                className="inline-flex items-center text-brand-violet hover:underline touch:min-h-11"
                href={`mailto:${siteConfig.supportEmail}`}
              >
                {siteConfig.supportEmail}
              </a>
            </dd>
            <dt className="text-muted-foreground">Social</dt>
            <dd className="flex flex-wrap gap-3">
              {Object.entries(siteConfig.social).map(([network, url]) => (
                <a
                  key={network}
                  className="inline-flex items-center text-brand-violet capitalize hover:underline touch:min-h-11 touch:min-w-11"
                  href={url}
                >
                  {network}
                </a>
              ))}
            </dd>
            <dt className="text-muted-foreground">Currency: India / USA / unknown</dt>
            <dd>
              {currencyForCountry("IN")} / {currencyForCountry("US")} / {currencyForCountry(null)}
            </dd>
            <dt className="text-muted-foreground">Price format</dt>
            <dd>
              {formatPrice(1999, "INR")} · {formatPrice(150000, "INR")} · {formatPrice(29, "USD")}
            </dd>
          </dl>
        </Section>
      </div>
    </main>
  );
}
