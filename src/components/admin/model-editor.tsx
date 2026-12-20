"use client";

import { SaveIcon } from "lucide-react";
import { useState } from "react";
import { adminUpdateModel, adminUpdatePreset } from "@/app/admin/models/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { adminSelectClass } from "@/components/admin/select-class";
import { useAdminAction } from "@/components/admin/use-admin-action";

// Editors on /admin/models: one row per model (on / off, credits, our cost, order, badge) and
// one form per ad tier (which models it uses). Each saves on its own and is written to the
// audit log.

export type ModelRowValues = {
  id: string;
  slug: string;
  enabled: boolean;
  credits: number;
  cost_usd_per_unit: number;
  sort_order: number;
  badge: string | null;
};

export function ModelRowEditor({ model }: { model: ModelRowValues }) {
  const { pending, run } = useAdminAction();
  const [values, setValues] = useState({
    enabled: model.enabled,
    credits: String(model.credits),
    cost: String(model.cost_usd_per_unit),
    sort: String(model.sort_order),
    badge: model.badge ?? "",
  });
  const changed =
    values.enabled !== model.enabled ||
    values.credits !== String(model.credits) ||
    values.cost !== String(model.cost_usd_per_unit) ||
    values.sort !== String(model.sort_order) ||
    values.badge !== (model.badge ?? "");
  const set = (key: keyof typeof values) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setValues((old) => ({ ...old, [key]: event.target.value }));

  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        run(() =>
          adminUpdateModel({
            modelId: model.id,
            enabled: values.enabled,
            credits: values.credits,
            cost_usd_per_unit: values.cost,
            sort_order: values.sort,
            badge: values.badge,
          }),
        );
      }}
    >
      <label className="flex h-9 items-center gap-2 text-xs text-muted-foreground">
        <Switch
          checked={values.enabled}
          onCheckedChange={(enabled) => setValues((old) => ({ ...old, enabled }))}
          aria-label={`${model.slug} switched on`}
        />
        On
      </label>
      <label className="w-24 space-y-1 text-xs text-muted-foreground">
        Credits
        <Input type="number" min={0} step={1} value={values.credits} onChange={set("credits")} />
      </label>
      <label className="w-28 space-y-1 text-xs text-muted-foreground">
        Our cost ($)
        <Input type="number" min={0} step="any" value={values.cost} onChange={set("cost")} />
      </label>
      <label className="w-20 space-y-1 text-xs text-muted-foreground">
        Order
        <Input type="number" step={1} value={values.sort} onChange={set("sort")} />
      </label>
      <label className="w-28 space-y-1 text-xs text-muted-foreground">
        Badge
        <Input maxLength={20} placeholder="none" value={values.badge} onChange={set("badge")} />
      </label>
      <Button type="submit" size="sm" variant="outline" disabled={pending || !changed}>
        <SaveIcon aria-hidden />
        Save
      </Button>
    </form>
  );
}

export type PresetOption = { id: string; name: string; enabled: boolean };

export function PresetEditor({
  tier,
  preset,
  options,
}: {
  tier: "standard" | "hd" | "premium";
  preset: {
    avatar_model_id: string;
    voice_model_id: string;
    broll_model_id: string;
    broll_clips: number;
    broll_clip_seconds: number;
  };
  options: { avatar: PresetOption[]; voice: PresetOption[]; video: PresetOption[] };
}) {
  const { pending, run } = useAdminAction();
  const [values, setValues] = useState({
    avatar_model_id: preset.avatar_model_id,
    voice_model_id: preset.voice_model_id,
    broll_model_id: preset.broll_model_id,
    broll_clips: String(preset.broll_clips),
    broll_clip_seconds: String(preset.broll_clip_seconds),
  });
  const pick = (key: keyof typeof values, list: PresetOption[], label: string) => (
    <label className="space-y-1 text-xs text-muted-foreground">
      {label}
      <select
        className={adminSelectClass}
        value={values[key]}
        onChange={(event) => setValues((old) => ({ ...old, [key]: event.target.value }))}
      >
        {list.map((option) => (
          <option key={option.id} value={option.id} disabled={!option.enabled}>
            {option.name}
            {option.enabled ? "" : " (off)"}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <form
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_2fr_2fr_1fr_1fr_auto] lg:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        if (!window.confirm(`Change the ${tier} tier? New ads use it right away.`)) return;
        run(() => adminUpdatePreset({ tier, ...values }));
      }}
    >
      {pick("avatar_model_id", options.avatar, "Presenter (sets the price)")}
      {pick("voice_model_id", options.voice, "Voice")}
      {pick("broll_model_id", options.video, "B-roll")}
      <label className="space-y-1 text-xs text-muted-foreground">
        B-roll clips
        <Input
          type="number"
          min={0}
          max={6}
          value={values.broll_clips}
          onChange={(event) => setValues((old) => ({ ...old, broll_clips: event.target.value }))}
        />
      </label>
      <label className="space-y-1 text-xs text-muted-foreground">
        Seconds each
        <Input
          type="number"
          min={3}
          max={15}
          value={values.broll_clip_seconds}
          onChange={(event) =>
            setValues((old) => ({ ...old, broll_clip_seconds: event.target.value }))
          }
        />
      </label>
      <Button type="submit" variant="outline" disabled={pending}>
        <SaveIcon aria-hidden />
        Save
      </Button>
    </form>
  );
}
