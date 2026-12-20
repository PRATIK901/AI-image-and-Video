"use client";

import { CheckIcon, MicIcon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { languageContent } from "@config/landing";
import { languageSamples, type AdLanguage } from "@config/samples";
import { LazyVideo } from "@/components/marketing/lazy-video";
import { PhoneFrame, VideoChip } from "@/components/marketing/phone-frame";
import { SectionHeading } from "@/components/marketing/section-heading";
import { FadeIn } from "@/components/motion/fade-in";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const { eyebrow, title, description, options, points } = languageContent;

// "Speak your customer's language": the same ad with an English / Hindi / Hinglish
// switcher that swaps the video and the caption.
export function LanguageSwitcher() {
  const reduceMotion = useReducedMotion() === true;
  const [language, setLanguage] = useState<AdLanguage>("Hinglish");
  const current = options.find((option) => option.language === language) ?? options[0];
  const sample = languageSamples[current.language];

  return (
    <section
      id="languages"
      aria-labelledby="languages-title"
      className="relative isolate scroll-mt-20 overflow-hidden px-4 py-20 sm:px-6 sm:py-28"
    >
      <div
        aria-hidden
        className="absolute top-1/2 left-1/2 -z-10 size-[36rem] -translate-1/2 rounded-full bg-brand-gradient opacity-10 blur-3xl"
      />
      <div className="mx-auto max-w-5xl">
        <SectionHeading
          id="languages-title"
          eyebrow={eyebrow}
          title={title}
          description={description}
        />

        <FadeIn className="mt-12">
          <Tabs
            value={language}
            onValueChange={(value: AdLanguage) => setLanguage(value)}
            className="grid! gap-6 md:grid-cols-[auto_1fr] md:gap-x-14 md:gap-y-0"
          >
            {/* Phones: switcher, then video, then caption. Desktop: video on the left. */}
            <div className="min-w-0 md:col-start-2 md:self-end">
              <p id="language-switcher-label" className="mb-3 text-sm text-muted-foreground">
                Choose a language
              </p>
              <TabsList aria-labelledby="language-switcher-label" className="h-[3.25rem]!">
                {options.map((option) => (
                  <TabsTrigger
                    key={option.language}
                    value={option.language}
                    lang={option.lang === "hi" ? "hi" : undefined}
                    className="px-4 sm:px-5"
                  >
                    {option.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            {/* Phone: the video swaps when the language changes */}
            <PhoneFrame className="mx-auto w-[220px] sm:w-[250px] md:col-start-1 md:row-span-2 md:row-start-1">
              <motion.div
                key={current.language}
                initial={{ opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.45 }}
                className="absolute inset-0"
              >
                <LazyVideo
                  src={sample.video}
                  poster={sample.poster}
                  playing={!reduceMotion}
                  className="absolute inset-0 size-full object-cover"
                />
                <div className="absolute inset-x-3 top-6 flex justify-between">
                  <VideoChip>{current.language}</VideoChip>
                  <VideoChip title="AI-generated">AI</VideoChip>
                </div>
                <p
                  lang={current.lang}
                  aria-hidden
                  className="absolute inset-x-3 bottom-[24%] rounded-lg bg-black/65 px-3 py-2 text-center text-sm leading-snug font-semibold text-white"
                >
                  {current.caption}
                </p>
              </motion.div>
            </PhoneFrame>

            <div className="min-w-0 md:col-start-2 md:self-start">
              {options.map((option) => (
                <TabsContent key={option.language} value={option.language} className="md:mt-6">
                  <motion.figure
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35 }}
                    className="rounded-2xl glass p-5"
                  >
                    <figcaption className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      <MicIcon aria-hidden className="size-3.5 text-brand-cyan" />
                      Caption · {option.language}
                    </figcaption>
                    <blockquote
                      lang={option.lang}
                      className="mt-3 text-xl font-semibold sm:text-2xl"
                    >
                      {option.caption}
                    </blockquote>
                  </motion.figure>
                </TabsContent>
              ))}

              <ul className="mt-6 space-y-3">
                {points.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-gradient text-primary-foreground">
                      <CheckIcon aria-hidden className="size-3" />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </Tabs>
        </FadeIn>
      </div>
    </section>
  );
}
