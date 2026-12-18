import { describe, expect, it } from "vitest";
import { productDetailsSchema, productErrors, productSchema } from "./product";

const details = {
  name: "  Vitamin C Serum ",
  brand: "",
  description: "",
  price: "1,299.50",
  currency: "inr",
  sourceUrl: "glowlabs.in/products/serum",
};
const IMAGE = "0f8fad5b-d9cb-469f-a165-70867728950e";

describe("productDetailsSchema", () => {
  it("tidies the form: trims, empty → null, price as a number, currency upper case, full link", () => {
    expect(productDetailsSchema.parse(details)).toEqual({
      name: "Vitamin C Serum",
      brand: null,
      description: null,
      price: 1299.5,
      currency: "INR",
      sourceUrl: "https://glowlabs.in/products/serum",
    });
  });

  it("allows no price and no link", () => {
    const parsed = productDetailsSchema.parse({ ...details, price: "", sourceUrl: "" });
    expect(parsed).toMatchObject({ price: null, sourceUrl: null });
  });

  it("explains bad fields", () => {
    const result = productDetailsSchema.safeParse({
      ...details,
      name: " ",
      price: "₹99",
      currency: "rupees",
      sourceUrl: "not a link",
    });
    expect(result.success).toBe(false);
    expect(productErrors(result.error!)).toEqual({
      name: "Give the product a name.",
      price: "Enter a price like 1299 or 1299.50.",
      currency: "Pick a currency.",
      sourceUrl: "Enter a link like yourstore.in/product.",
    });
  });
});

describe("productSchema", () => {
  const full = {
    ...details,
    benefits: [" Brighter-looking skin ", "", "Light feel"],
    targetCustomer: " Busy people ",
    painPoints: [],
    imageIds: [IMAGE],
  };

  it("drops blank benefit lines and keeps the photo order", () => {
    expect(productSchema.parse(full)).toMatchObject({
      benefits: ["Brighter-looking skin", "Light feel"],
      targetCustomer: "Busy people",
      painPoints: [],
      imageIds: [IMAGE],
    });
  });

  it("limits benefits to 5 short lines and photos to real ids", () => {
    const tooMany = productSchema.safeParse({ ...full, benefits: ["1", "2", "3", "4", "5", "6"] });
    expect(productErrors(tooMany.error!).benefits).toBe("Add up to 5 benefits.");
    const tooLong = productSchema.safeParse({ ...full, painPoints: ["x".repeat(151)] });
    expect(productErrors(tooLong.error!).painPoints).toMatch(/up to 150 characters/);
    expect(productSchema.safeParse({ ...full, imageIds: ["photo-1"] }).success).toBe(false);
  });
});
