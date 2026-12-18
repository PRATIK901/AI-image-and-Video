"use client";

import { PenLineIcon } from "lucide-react";
import { useId } from "react";
import { languageById, scriptLanguages } from "@config/scripts";
import type { StepProps } from "@/components/create/wizard-types";
import { ChoiceChips } from "@/components/dashboard/choice-chips";
import { FormSection } from "@/components/dashboard/form-parts";
import { Button } from "@/components/ui/button";
import { VoicePicker } from "@/components/voices/voice-picker";

// Step 4: the ad's language (English / Hindi / Hinglish), a voice that speaks it, and the
// speed. The script, the presenter and the voice must all use the same language.

export function StepVoice({
  draft,
  change,
  data,
  onRewrite,
}: StepProps & { onRewrite: () => void }) {
  const id = useId();
  const language = languageById(draft.language);
  const presenter = data.presenters.find((item) => item.id === draft.presenterId);
  const scriptLanguage = draft.script && languageById(draft.script.language);

  return (
    <div className="space-y-5">
      <FormSection title="Language">
        <ChoiceChips
          legend="The ad is spoken in"
          name={`${id}-language`}
          options={scriptLanguages.map((item) => ({ value: item.id, label: item.name }))}
          value={draft.language}
          onChange={(next) =>
            change((current) => {
              const voice = data.voices.find((item) => item.id === current.voiceId);
              const keepVoice = voice?.language === languageById(next).adLanguage;
              return { language: next, voiceId: keepVoice ? current.voiceId : null };
            })
          }
        />
        {scriptLanguage && scriptLanguage.id !== draft.language && (
          <div
            role="alert"
            className="space-y-2 rounded-xl border border-warning/40 bg-warning/10 p-3"
          >
            <p className="text-sm">
              Your script is in {scriptLanguage.name}. Write it again in {language.name}, or switch
              back.
            </p>
            <Button type="button" variant="outline" size="sm" onClick={onRewrite}>
              <PenLineIcon aria-hidden />
              Rewrite the script
            </Button>
          </div>
        )}
        {presenter && !presenter.languages.includes(language.adLanguage) && (
          <p role="alert" className="text-sm text-warning">
            {presenter.name} doesn&apos;t present in {language.name}: pick another presenter in step
            3.
          </p>
        )}
      </FormSection>

      <FormSection
        title="Voice"
        description="Who says the script. Play a sample; the speed also changes the script's time estimate."
      >
        <VoicePicker
          voices={data.voices}
          value={{ voiceId: draft.voiceId, speed: draft.speed }}
          onChange={(voice) => change({ voiceId: voice.voiceId, speed: voice.speed })}
          language={language.adLanguage}
        />
      </FormSection>
    </div>
  );
}
