"use client";

import { productCurrencies, productLimits } from "@config/products";
import { FieldError } from "@/components/dashboard/form-parts";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ProductDetailsForm, ProductField } from "@/lib/validation/product";

// Name, brand, price + currency, product link and description. Used by "Upload manually"
// (Add product dialog) and the product editor.

export type DetailsErrors = Partial<Record<ProductField, string>>;

type FieldProps = {
  idPrefix: string;
  values: ProductDetailsForm;
  errors: DetailsErrors;
  onChange: <K extends keyof ProductDetailsForm>(field: K, value: ProductDetailsForm[K]) => void;
  /** Hide the description (the editor shows it in its own section). */
  withDescription?: boolean;
};

export const fieldIds = (prefix: string, field: string) => ({
  input: `${prefix}-${field}`,
  error: `${prefix}-${field}-error`,
});

/** aria-invalid + aria-describedby when the field has an error. */
export const errorProps = (prefix: string, field: ProductField, errors: DetailsErrors) =>
  errors[field]
    ? { "aria-invalid": true as const, "aria-describedby": fieldIds(prefix, field).error }
    : {};

const labelClass = "text-sm font-medium";

export function ProductDetailsFields({
  idPrefix,
  values,
  errors,
  onChange,
  withDescription = true,
}: FieldProps) {
  const ids = (field: ProductField) => fieldIds(idPrefix, field);
  const invalid = (field: ProductField) => errorProps(idPrefix, field, errors);
  // Imported pages can use a currency we don't list: keep it as an option.
  const currencies = (productCurrencies as readonly string[]).includes(values.currency)
    ? productCurrencies
    : [values.currency, ...productCurrencies].filter(Boolean);

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor={ids("name").input} className={labelClass}>
          Product name
        </label>
        <Input
          id={ids("name").input}
          value={values.name}
          maxLength={productLimits.name}
          placeholder="Vitamin C face serum, 30 ml"
          autoComplete="off"
          required
          onChange={(event) => onChange("name", event.target.value)}
          {...invalid("name")}
        />
        <FieldError id={ids("name").error} message={errors.name} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={ids("brand").input} className={labelClass}>
            Brand <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Input
            id={ids("brand").input}
            value={values.brand}
            maxLength={productLimits.brand}
            placeholder="Glow Labs"
            autoComplete="off"
            onChange={(event) => onChange("brand", event.target.value)}
            {...invalid("brand")}
          />
          <FieldError id={ids("brand").error} message={errors.brand} />
        </div>

        <div className="space-y-1.5">
          <label htmlFor={ids("price").input} className={labelClass}>
            Price <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <div className="flex gap-2">
            <label htmlFor={ids("currency").input} className="sr-only">
              Currency
            </label>
            <select
              id={ids("currency").input}
              value={values.currency}
              onChange={(event) => onChange("currency", event.target.value)}
              className="h-10 shrink-0 rounded-lg border border-input bg-input/30 px-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm touch:h-11"
              {...invalid("currency")}
            >
              {currencies.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
            <Input
              id={ids("price").input}
              value={values.price}
              inputMode="decimal"
              placeholder="1299"
              autoComplete="off"
              onChange={(event) => onChange("price", event.target.value)}
              {...invalid("price")}
            />
          </div>
          <FieldError id={ids("price").error} message={errors.price ?? errors.currency} />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={ids("sourceUrl").input} className={labelClass}>
          Product page <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <Input
          id={ids("sourceUrl").input}
          value={values.sourceUrl}
          type="url"
          inputMode="url"
          placeholder="yourstore.in/products/serum"
          autoComplete="off"
          onChange={(event) => onChange("sourceUrl", event.target.value)}
          {...invalid("sourceUrl")}
        />
        <FieldError id={ids("sourceUrl").error} message={errors.sourceUrl} />
      </div>

      {withDescription && (
        <div className="space-y-1.5">
          <label htmlFor={ids("description").input} className={labelClass}>
            Description <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Textarea
            id={ids("description").input}
            value={values.description}
            maxLength={productLimits.description}
            rows={4}
            placeholder="What it is, what's in it, how to use it."
            onChange={(event) => onChange("description", event.target.value)}
            {...invalid("description")}
          />
          <FieldError id={ids("description").error} message={errors.description} />
        </div>
      )}
    </div>
  );
}
