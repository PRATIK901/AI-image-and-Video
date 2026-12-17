"use client";

import { CheckCircle2Icon, SendIcon } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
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

// Contact form. For now it only checks the fields (zod) and shows a thank-you message.
// TODO: send the message by email (Resend) from a Server Action that re-checks it with
// contactSchema and is rate-limited (Upstash).
export function ContactForm() {
  const [values, setValues] = useState<Values>(emptyValues);
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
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
    setSentTo(data.email);
  }

  function reset() {
    setValues(emptyValues);
    setErrors({});
    setSubmitted(false);
    setSentTo(null);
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
    <form noValidate onSubmit={handleSubmit} className="space-y-5 rounded-2xl glass p-5 sm:p-8">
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

      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">{contactContent.replyTime}</p>
        <Button type="submit" size="lg" className="w-full sm:w-auto">
          <SendIcon aria-hidden="true" />
          Send message
        </Button>
      </div>
    </form>
  );
}
