"use client";

import { CheckCircle2Icon, Loader2Icon, SendIcon } from "lucide-react";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { contactContent } from "@config/company";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { contactSchema, type ContactInput } from "@/lib/validation/contact";
import { submitContact } from "@/app/(marketing)/contact/actions";

type Field = keyof ContactInput;
type Values = Omit<ContactInput, "topic"> & { topic: ContactInput["topic"] | "" };
type Errors = Partial<Record<Field, string>>;

const emptyValues: Values = { name: "", email: "", company: "", topic: "", message: "" };
const fieldOrder: Field[] = ["name", "email", "company", "topic", "message"];
const topicItems = contactContent.topics.map((topic) => ({ value: topic, label: topic }));
const MESSAGE_MAX = 2000;

function validate(values: Values) {
  const result = contactSchema.safeParse(values);
  if (result.success) return { data: result.data, errors: {} };
  const { fieldErrors } = z.flattenError(result.error);
  const errors: Errors = {};
  for (const field of fieldOrder) {
    const message = fieldErrors[field]?.[0];
    if (message) errors[field] = message;
  }
  return { data: null, errors };
}

// Shared label + error text around one form control.
function FormField({
  id,
  label,
  optional,
  error,
  hint,
  children,
}: {
  id: Field;
  label: string;
  optional?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label id={`${id}-label`} htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
        {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </label>
      {children}
      <div className="mt-1.5 flex justify-between gap-4 text-xs">
        <p id={`${id}-error`} className="text-destructive" aria-live="polite">
          {error}
        </p>
        {hint && <p className="shrink-0 text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}

// Contact form: checks the fields (zod) here for quick hints, then sends them to the server
// action, which checks everything again, saves the message and emails the team
// (src/server/contact.ts).
export function ContactForm() {
  const [values, setValues] = useState<Values>(emptyValues);
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, startSending] = useTransition();
  // hidden from people; bots that fill in every field fill this one too
  const [trap, setTrap] = useState("");
  const successRef = useRef<HTMLHeadingElement>(null);

  // Move keyboard / screen-reader focus to the thank-you message once it appears.
  useEffect(() => {
    if (sentTo) successRef.current?.focus();
  }, [sentTo]);

  function update<K extends Field>(field: K, value: Values[K]) {
    const next = { ...values, [field]: value };
    setValues(next);
    // After the first submit, errors update as the visitor types.
    if (submitted) setErrors(validate(next).errors);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    const { data, errors: nextErrors } = validate(values);
    setErrors(nextErrors);
    if (!data) {
      const firstInvalid = fieldOrder.find((field) => nextErrors[field]);
      if (firstInvalid) document.getElementById(firstInvalid)?.focus();
      return;
    }
    setSendError(null);
    startSending(async () => {
      const result = await submitContact(data, trap).catch(() => ({
        error: "Couldn't reach us. Check your connection and try again.",
      }));
      if ("error" in result) {
        setSendError(result.error);
        toast.error(result.error);
        return;
      }
      setSentTo(data.email);
    });
  }

  function reset() {
    setValues(emptyValues);
    setErrors({});
    setSubmitted(false);
    setSentTo(null);
    setSendError(null);
  }

  const a11y = (field: Field) => ({
    id: field,
    name: field,
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": `${field}-error`,
  });

  if (sentTo) {
    const { success } = contactContent;
    return (
      <div role="status" className="rounded-2xl glass p-6 text-center sm:p-10">
        <CheckCircle2Icon aria-hidden="true" className="mx-auto size-12 text-success" />
        <h2 ref={successRef} tabIndex={-1} className="mt-4 text-2xl font-semibold outline-none">
          {success.title}
        </h2>
        <p className="mt-2 text-muted-foreground">
          {success.description} <span className="font-medium text-foreground">{sentTo}</span>.{" "}
          {contactContent.replyTime}
        </p>
        <Button variant="outline" className="mt-6" onClick={reset}>
          {success.again}
        </Button>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-busy={sending}
      className="space-y-5 rounded-2xl glass p-5 sm:p-8"
    >
      {/* the trap field: off screen, out of the tab order, hidden from screen readers */}
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={trap}
          onChange={(e) => setTrap(e.target.value)}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id="name" label="Your name" error={errors.name}>
          <Input
            {...a11y("name")}
            autoComplete="name"
            value={values.name}
            onChange={(e) => update("name", e.target.value)}
          />
        </FormField>
        <FormField id="email" label="Work email" error={errors.email}>
          <Input
            {...a11y("email")}
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@brand.com"
            value={values.email}
            onChange={(e) => update("email", e.target.value)}
          />
        </FormField>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id="company" label="Brand or company" optional error={errors.company}>
          <Input
            {...a11y("company")}
            autoComplete="organization"
            value={values.company}
            onChange={(e) => update("company", e.target.value)}
          />
        </FormField>
        <FormField id="topic" label="Topic" error={errors.topic}>
          <Select
            items={topicItems}
            value={values.topic || null}
            onValueChange={(value) => {
              const topic = contactContent.topics.find((candidate) => candidate === value);
              if (topic) update("topic", topic);
            }}
          >
            <SelectTrigger {...a11y("topic")} aria-labelledby="topic-label" className="w-full">
              <SelectValue placeholder="Choose a topic" />
            </SelectTrigger>
            <SelectContent>
              {topicItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>

      <FormField
        id="message"
        label="Message"
        error={errors.message}
        hint={`${values.message.length.toLocaleString("en-IN")} / ${MESSAGE_MAX.toLocaleString("en-IN")}`}
      >
        <Textarea
          {...a11y("message")}
          rows={6}
          maxLength={MESSAGE_MAX}
          placeholder="Tell us about your brand and what you need."
          className="min-h-36"
          value={values.message}
          onChange={(e) => update("message", e.target.value)}
        />
      </FormField>

      <p role="alert" className="text-sm text-destructive empty:hidden">
        {sendError}
      </p>

      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">{contactContent.replyTime}</p>
        <Button type="submit" size="lg" disabled={sending} className="w-full sm:w-auto">
          {sending ? (
            <Loader2Icon aria-hidden="true" className="animate-spin" />
          ) : (
            <SendIcon aria-hidden="true" />
          )}
          {sending ? "Sending…" : "Send message"}
        </Button>
      </div>
    </form>
  );
}
