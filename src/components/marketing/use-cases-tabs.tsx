"use client";

import { CheckIcon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useCasesContent } from "@config/landing";
import { sampleAds } from "@config/samples";
import { LazyVideo } from "@/components/marketing/lazy-video";
import { PhoneFrame, VideoChip } from "@/components/marketing/phone-frame";
import { SectionHeading } from "@/components/marketing/section-heading";
import { FadeIn } from "@/components/motion/fade-in";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const firstCase = useCasesContent.cases[0]?.id;

// Tabs per category: each shows a sample ad, a short pitch and 3 benefits.
export function UseCasesTabs() {
  const reduceMotion = useReducedMotion() === true;
  const { eyebrow, title, description, cases } = useCasesContent;

  return (
    <section
      id="use-cases"
      aria-labelledby="use-cases-title"
      className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28"
    >
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          id="use-cases-title"
          eyebrow={eyebrow}
          title={title}
          description={description}
        />

        <FadeIn className="mt-12">
          <Tabs defaultValue={firstCase} className="gap-8">
            {/* Wraps onto two rows on small phones, so every tab stays visible */}
            <TabsList className="mx-auto h-auto! max-w-full flex-wrap gap-1">
              {cases.map((useCase) => (
                <TabsTrigger
                  key={useCase.id}
                  value={useCase.id}
                  className="h-9 flex-none px-4 touch:h-11"
                >
                  {useCase.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {cases.map((useCase) => {
              const ad = sampleAds.find((sample) => sample.id === useCase.sampleId);
              return (
                <TabsContent key={useCase.id} value={useCase.id}>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="grid items-center gap-8 rounded-3xl glass p-5 sm:p-8 md:grid-cols-[auto_1fr] md:gap-12"
                  >
                    {ad && (
                      <PhoneFrame className="mx-auto w-[200px] sm:w-[230px]">
                        <LazyVideo
                          src={ad.video}
                          poster={ad.poster}
                          playing={!reduceMotion}
                          className="absolute inset-0 size-full object-cover"
                        />
                        <div className="absolute inset-x-3 top-6 flex justify-between">
                          <VideoChip>{ad.language}</VideoChip>
                          <VideoChip title="AI-generated">AI</VideoChip>
                        </div>
                        <span className="sr-only">
                          Sample ad: {ad.title}, in {ad.language}. AI-generated.
                        </span>
                      </PhoneFrame>
                    )}
                    <div>
                      <h3 className="text-2xl font-bold sm:text-3xl">{useCase.label}</h3>
                      <p className="mt-3 text-base text-pretty text-muted-foreground sm:text-lg">
                        {useCase.pitch}
                      </p>
                      <ul className="mt-6 space-y-3">
                        {useCase.benefits.map((benefit) => (
                          <li key={benefit} className="flex items-start gap-3 text-base">
                            <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-gradient text-primary-foreground">
                              <CheckIcon aria-hidden className="size-3" />
                            </span>
                            {benefit}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </motion.div>
                </TabsContent>
              );
            })}
          </Tabs>
        </FadeIn>
      </div>
    </section>
  );
}
