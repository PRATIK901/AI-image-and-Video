import Link from "next/link";
import { MailIcon, ScaleIcon, ShieldAlertIcon } from "lucide-react";
import { company, contactContent } from "@config/company";
import { siteConfig } from "@config/site";
import { ContactForm } from "@/components/marketing/contact-form";
import { SectionHeading } from "@/components/marketing/section-heading";
import { FadeIn } from "@/components/motion/fade-in";
import { AnimatedGradient } from "@/components/motion/animated-gradient";
import { pageMetadata } from "@/lib/seo";

const { eyebrow, title, description } = contactContent;

export const metadata = pageMetadata({
  title: "Contact",
  description,
  path: "/contact",
});

const channels = [
  {
    icon: MailIcon,
    title: "Sales & support",
    text: "Plans, agency setups and help with your account.",
    email: company.supportEmail,
  },
  {
    icon: ShieldAlertIcon,
    title: "Report misuse",
    text: "Content that breaks our rules or uses someone's likeness without consent.",
    email: company.abuseEmail,
  },
];

// /contact — contact form (saved + emailed to the team: src/server/contact.ts) and other ways to
// reach us.
// Words: config/company.ts (contactContent).
export default function ContactPage() {
  return (
    <div className="relative isolate overflow-hidden px-4 pt-12 pb-20 sm:px-6 sm:pt-16 sm:pb-28">
      <AnimatedGradient />
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          as="h1"
          id="contact-title"
          eyebrow={eyebrow}
          title={title}
          description={description}
        />

        <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-12">
          <FadeIn className="space-y-4">
            {channels.map(({ icon: Icon, title: channelTitle, text, email }) => (
              <div key={email} className="rounded-2xl border border-border bg-surface p-5">
                <Icon aria-hidden="true" className="size-5 text-brand-cyan" />
                <h2 className="mt-3 font-semibold">{channelTitle}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
                <a
                  href={`mailto:${email}`}
                  className="mt-3 inline-flex items-center text-sm font-medium underline decoration-brand-violet/60 underline-offset-4 hover:decoration-brand-violet touch:mt-1 touch:min-h-11"
                >
                  {email}
                </a>
              </div>
            ))}
            <div className="rounded-2xl border border-border bg-surface p-5">
              <ScaleIcon aria-hidden="true" className="size-5 text-brand-cyan" />
              <h2 className="mt-3 font-semibold">Complaints & legal</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Formal complaints go to our Grievance Officer.
              </p>
              <Link
                href={siteConfig.links.grievance.href}
                className="mt-3 inline-flex items-center text-sm font-medium underline decoration-brand-violet/60 underline-offset-4 hover:decoration-brand-violet touch:mt-1 touch:min-h-11"
              >
                {siteConfig.links.grievance.label} details
              </Link>
            </div>
          </FadeIn>

          <FadeIn delay={0.1}>
            <ContactForm />
          </FadeIn>
        </div>
      </div>
    </div>
  );
}
