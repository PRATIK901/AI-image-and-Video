import { describe, expect, it } from "vitest";
import { exportFileName } from "@config/account";
import { exportFiles, type ExportInput } from "./account-export";

const ws = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";

const input: ExportInput = {
  workspaceIds: [ws],
  projects: [{ id: "aaaaaaaa-0000-4000-8000-000000000001", name: "Glow Serum Ad!" }],
  variants: [
    {
      id: "v1",
      project_id: "aaaaaaaa-0000-4000-8000-000000000001",
      kind: "original",
      parent_variant_id: null,
      hook_text: "Dry skin?",
      language: "en",
      status: "ready",
      outputs: {
        "9:16": `workspaces/${ws}/renders/v1/a.mp4`,
        "1:1": `workspaces/${ws}/renders/v1/b.mp4`,
      },
      duration_seconds: 20,
      created_at: "2026-12-20T10:00:00Z",
    },
    {
      id: "v2",
      project_id: "aaaaaaaa-0000-4000-8000-000000000001",
      kind: "hook",
      parent_variant_id: null,
      hook_text: "Still making",
      language: "en",
      status: "generating",
      outputs: { "9:16": `workspaces/${ws}/renders/v2/a.mp4` },
      duration_seconds: null,
      created_at: "2026-12-21T10:00:00Z",
    },
  ],
  products: [{ id: "bbbbbbbb-0000-4000-8000-000000000002", name: "Glow Serum" }],
  productImages: [
    {
      product_id: "bbbbbbbb-0000-4000-8000-000000000002",
      storage_key: `workspaces/${ws}/products/2.webp`,
      sort_order: 2,
    },
    {
      product_id: "bbbbbbbb-0000-4000-8000-000000000002",
      storage_key: `workspaces/${ws}/products/1.jpg`,
      sort_order: 1,
    },
  ],
  brandKits: [
    {
      id: "cccccccc-0000-4000-8000-000000000003",
      name: "Glow",
      logo_key: `workspaces/${ws}/logos/l.png`,
      logo_dark_key: null,
    },
  ],
  studioImages: [
    {
      id: "dddddddd-0000-4000-8000-000000000004",
      kind: "scene",
      status: "ready",
      storage_key: `workspaces/${ws}/jobs/j/1.png`,
      created_at: "2026-12-22T08:00:00Z",
    },
    {
      id: "eeeeeeee-0000-4000-8000-000000000005",
      kind: "scene",
      status: "failed",
      storage_key: null,
      created_at: "2026-12-22T08:00:00Z",
    },
  ],
};

describe("exportFiles", () => {
  it("names every finished file by kind, in a readable, unique folder", () => {
    expect(exportFiles(input)).toEqual([
      {
        name: "ads/glow-serum-ad-aaaaaaaa/glow-serum-ad_hook1_9x16.mp4",
        key: `workspaces/${ws}/renders/v1/a.mp4`,
      },
      {
        name: "ads/glow-serum-ad-aaaaaaaa/glow-serum-ad_hook1_1x1.mp4",
        key: `workspaces/${ws}/renders/v1/b.mp4`,
      },
      { name: "products/glow-serum-bbbbbbbb/photo-1.jpg", key: `workspaces/${ws}/products/1.jpg` },
      {
        name: "products/glow-serum-bbbbbbbb/photo-2.webp",
        key: `workspaces/${ws}/products/2.webp`,
      },
      { name: "brand-kits/glow-cccccccc/logo.png", key: `workspaces/${ws}/logos/l.png` },
      { name: "images/scene-2026-12-22-dddddddd.png", key: `workspaces/${ws}/jobs/j/1.png` },
    ]);
  });

  it("never includes files outside the person's own workspaces", () => {
    const sneaky: ExportInput = {
      ...input,
      productImages: [
        {
          product_id: "bbbbbbbb-0000-4000-8000-000000000002",
          storage_key: `workspaces/${other}/products/x.jpg`,
          sort_order: 1,
        },
        {
          product_id: "bbbbbbbb-0000-4000-8000-000000000002",
          storage_key: `workspaces/${ws}/../${other}/y.jpg`,
          sort_order: 2,
        },
        {
          product_id: "bbbbbbbb-0000-4000-8000-000000000002",
          storage_key: "presenters/face.png",
          sort_order: 3,
        },
      ],
    };
    const keys = exportFiles(sneaky).map((file) => file.key);
    expect(keys.some((key) => key.includes(other) || key.startsWith("presenters/"))).toBe(false);
    expect(exportFiles({ ...input, workspaceIds: [] })).toEqual([]);
  });
});

describe("exportFileName", () => {
  it("is a safe file name from the brand and day", () => {
    expect(exportFileName("Glow & Co.", "2026-12-24")).toBe("glow-co-data-2026-12-24.zip");
    expect(exportFileName("नमस्ते", "2026-12-24")).toBe("account-data-2026-12-24.zip");
  });
});
