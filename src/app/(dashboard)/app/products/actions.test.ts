import { beforeEach, describe, expect, it, vi } from "vitest";
import { moderationUnavailable } from "@/lib/moderation";

// Stand-ins: the current workspace, the page reader, the text model, R2 and a tiny
// in-memory database (products + product_images).
vi.mock("server-only", () => ({}));
const limit = vi.hoisted(() => ({ busy: null as string | null, actions: [] as string[] }));
vi.mock("@/server/rate-limit", () => ({
  slowDownFor: async (action: string) => (limit.actions.push(action), limit.busy),
}));

const WS = "11111111-1111-4111-8111-111111111111";
const OTHER_WS = "22222222-2222-4222-8222-222222222222";
const USER = "33333333-3333-4333-8333-333333333333";
const PRODUCT = "00000000-0000-4000-8000-000000000081";
const OTHER_PRODUCT = "00000000-0000-4000-8000-000000000082";
const PHOTO_1 = "00000000-0000-4000-8000-000000000091";
const PHOTO_2 = "00000000-0000-4000-8000-000000000092";
const KEY = (name: string) => `workspaces/${WS}/products/${name}.jpg`;
const UPLOAD = KEY("0f8fad5b-d9cb-469f-a165-70867728950e");

type Row = Record<string, unknown> & { id: string };

const state = vi.hoisted(() => ({
  tables: { products: [] as Row[], product_images: [] as Row[] } as Record<string, Row[]>,
  recentImports: 0,
  page: null as unknown,
  summary: null as unknown,
  photos: [] as { key: string; sourceUrl: string }[],
  stored: { size: 200_000, contentType: "image/jpeg" } as {
    size: number;
    contentType: string;
  } | null,
  deleted: [] as string[],
  rpc: [] as [string, unknown][],
  refreshed: 0,
  readCalls: 0,
  moderationDown: false,
}));

vi.mock("next/cache", () => ({ refresh: () => (state.refreshed += 1) }));
vi.mock("@/server/dashboard", () => ({
  getAppContext: async () => ({
    user: { id: USER },
    workspace: { id: WS, name: "Glow Labs", currency: "INR" },
  }),
}));
vi.mock("@/lib/r2", () => ({
  getObjectInfo: async () => state.stored,
  deleteObject: async (key: string) => void state.deleted.push(key),
  publicUrlOrNull: (key: string) => `https://cdn.test/${key}`,
}));
vi.mock("@/server/llm", () => ({
  moderateText: async (text: string) => {
    if (state.moderationDown) throw new Error("text model unreachable");
    return /cures/i.test(text)
      ? { allowed: false, reasons: [{ category: "medical_claim", detail: "cures acne" }] }
      : { allowed: true, reasons: [] };
  },
  summariseProduct: async () => {
    if (state.summary instanceof Error) throw state.summary;
    return state.summary;
  },
}));
vi.mock("@/server/product-import", () => ({
  readProductPage: async () => {
    state.readCalls += 1;
    if (state.page instanceof Error) throw state.page;
    return state.page;
  },
  copyImagesToR2: async () => state.photos,
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    rpc: async (name: string, args: { p_product_id: string; p_image_ids: string[] }) => {
      state.rpc.push([name, args]);
      const images = state.tables.product_images;
      const removed = images.filter(
        (image) => image.product_id === args.p_product_id && !args.p_image_ids.includes(image.id),
      );
      state.tables.product_images = images.filter((image) => !removed.includes(image));
      return { data: removed.map((image) => image.storage_key), error: null };
    },
    from: (table: string) => {
      const filters: ((row: Row) => boolean)[] = [];
      let op: "select" | "insert" | "update" | "delete" = "select";
      let payload: Record<string, unknown> | Record<string, unknown>[] = {};
      let countOnly = false;
      const rows = () => state.tables[table];
      const matching = () => rows().filter((row) => filters.every((keep) => keep(row)));
      const run = () => {
        if (op === "insert") {
          const added = (Array.isArray(payload) ? payload : [payload]).map((values, index) => ({
            id: `00000000-0000-4000-8000-0000000001${rows().length + index}`,
            ...values,
          }));
          rows().push(...added);
          return { data: added.map((row) => ({ ...row })), error: null };
        }
        if (op === "update") {
          matching().forEach((row) => Object.assign(row, payload));
          return { data: null, error: null };
        }
        if (op === "delete") {
          const gone = matching();
          state.tables[table] = rows().filter((row) => !gone.includes(row));
          if (table === "products") {
            const ids = gone.map((row) => row.id);
            state.tables.product_images = state.tables.product_images.filter(
              (image) => !ids.includes(image.product_id as string),
            );
          }
          return { data: null, error: null };
        }
        if (countOnly && table === "products") return { count: state.recentImports, error: null };
        const found = matching().map((row) => ({ ...row }));
        return { data: found, count: found.length, error: null };
      };
      const query = {
        select: (_columns?: string, options?: { head?: boolean }) => (
          (countOnly = Boolean(options?.head)),
          query
        ),
        insert: (values: typeof payload) => ((op = "insert"), (payload = values), query),
        update: (values: Record<string, unknown>) => ((op = "update"), (payload = values), query),
        delete: () => ((op = "delete"), query),
        eq: (column: string, value: unknown) => (
          filters.push((row) => row[column] === value),
          query
        ),
        not: () => query,
        gte: () => query,
        order: (column: string, options?: { ascending?: boolean }) => {
          const direction = options?.ascending === false ? -1 : 1;
          state.tables[table].sort(
            (a, b) => direction * ((a[column] as number) - (b[column] as number)),
          );
          return query;
        },
        single: async () => {
          const result = run();
          return { ...result, data: Array.isArray(result.data) ? result.data[0] : result.data };
        },
        maybeSingle: async () => {
          const result = run();
          return { data: Array.isArray(result.data) ? (result.data[0] ?? null) : result.data };
        },
        then: (resolve: (value: unknown) => void) => resolve(run()),
      };
      return query;
    },
  }),
}));

const { SafeFetchError } = await import("@/server/safe-fetch");
const actions = await import("./actions");
const { importProduct, createProduct, saveProduct, addProductPhoto, deleteProduct } = actions;

const page = {
  title: "Vitamin C Serum",
  description: "Brightening serum.",
  price: 599,
  currency: "INR",
  brand: "Glow Labs",
  images: ["https://cdn.shopify.com/a.jpg", "https://cdn.shopify.com/b.jpg"],
  sources: ["shopify", "open-graph"],
};
const summary = {
  benefits: ["Helps skin look brighter"],
  targetCustomer: "People who want an easy glow routine",
  painPoints: ["Dull-looking skin"],
};
const details = {
  name: "Kurta set",
  brand: "",
  description: "",
  price: "1899",
  currency: "INR",
  sourceUrl: "",
};
const products = () => state.tables.products;
const images = () => state.tables.product_images;

beforeEach(() => {
  state.tables = {
    products: [
      { id: PRODUCT, workspace_id: WS, name: "Serum" },
      { id: OTHER_PRODUCT, workspace_id: OTHER_WS, name: "Not yours" },
    ],
    product_images: [
      {
        id: PHOTO_1,
        product_id: PRODUCT,
        workspace_id: WS,
        storage_key: KEY("one"),
        sort_order: 0,
      },
      {
        id: PHOTO_2,
        product_id: PRODUCT,
        workspace_id: WS,
        storage_key: KEY("two"),
        sort_order: 1,
      },
    ],
  };
  state.recentImports = 0;
  state.page = page;
  state.summary = summary;
  state.photos = [
    { key: KEY("copied-a"), sourceUrl: page.images[0] },
    { key: KEY("copied-b"), sourceUrl: page.images[1] },
  ];
  state.stored = { size: 200_000, contentType: "image/jpeg" };
  state.deleted = [];
  state.rpc = [];
  state.refreshed = 0;
  state.readCalls = 0;
});

describe("importProduct", () => {
  it("saves the page's details, the summary and the copied photos", async () => {
    const result = await importProduct("glowlabs.in/products/serum");
    expect(result).toEqual({ productId: expect.any(String) });
    const saved = products().find((row) => row.id === (result as { productId: string }).productId);
    expect(saved).toMatchObject({
      workspace_id: WS,
      created_by: USER,
      name: "Vitamin C Serum",
      brand: "Glow Labs",
      price: 599,
      currency: "INR",
      source_url: "https://glowlabs.in/products/serum",
      benefits: summary.benefits,
      target_customer: summary.targetCustomer,
      pain_points: summary.painPoints,
    });
    const photos = images().filter((image) => image.product_id === saved!.id);
    expect(photos.map((photo) => [photo.storage_key, photo.source, photo.sort_order])).toEqual([
      [KEY("copied-a"), "scraped", 0],
      [KEY("copied-b"), "scraped", 1],
    ]);
  });

  it("still saves the product when the summary fails", async () => {
    state.summary = new Error("OpenRouter is down");
    state.photos = [];
    const result = await importProduct("https://glowlabs.in/products/serum");
    const saved = products().find((row) => row.id === (result as { productId: string }).productId);
    expect(saved).toMatchObject({ benefits: [], target_customer: null, pain_points: [] });
  });

  it("falls back to the manual form when the shop blocks us", async () => {
    state.page = new SafeFetchError("error 503", "HTTP_ERROR", 503);
    const result = await importProduct("https://www.amazon.in/dp/B07");
    expect(result).toEqual({
      error: expect.stringMatching(/didn't let us read the page.*Add the details below/),
      prefill: {
        name: "",
        brand: "",
        description: "",
        price: "",
        currency: "INR",
        sourceUrl: "https://www.amazon.in/dp/B07",
      },
    });
    expect(products()).toHaveLength(2); // nothing saved
  });

  it("falls back when the page has only a <title> (e.g. a bot check)", async () => {
    state.page = { ...page, title: "Just a moment...", sources: ["html"], images: [] };
    const result = await importProduct("https://shop.in/p/1");
    expect(result).toMatchObject({
      error: expect.stringMatching(/couldn't find the product details/),
      prefill: { name: "Just a moment...", sourceUrl: "https://shop.in/p/1" },
    });
  });

  it("refuses bad links and too many imports without reading anything", async () => {
    expect(await importProduct("not a link")).toEqual({
      error: expect.stringMatching(/valid product link/),
    });
    state.recentImports = 30;
    expect(await importProduct("https://glowlabs.in/products/serum")).toMatchObject({
      error: expect.stringMatching(/30 products in the last hour/),
    });
    expect(state.readCalls).toBe(0);
  });

  it("asks people who import too fast to slow down, and offers the manual form", async () => {
    limit.busy = "Slow down a little.";
    expect(await importProduct("https://glowlabs.in/products/serum")).toMatchObject({
      error: "Slow down a little. You can also add it by hand below.",
      prefill: { sourceUrl: "https://glowlabs.in/products/serum" },
    });
    limit.busy = null;
    expect(state.readCalls).toBe(0);
    expect(limit.actions).toContain("import");
  });
});

describe("createProduct", () => {
  it("saves the form and the uploaded photos", async () => {
    const result = await createProduct(details, [UPLOAD]);
    const id = (result as { productId: string }).productId;
    expect(products().find((row) => row.id === id)).toMatchObject({
      name: "Kurta set",
      price: 1899,
      currency: "INR",
      source_url: null,
    });
    expect(images().find((image) => image.product_id === id)).toMatchObject({
      storage_key: UPLOAD,
      source: "upload",
      sort_order: 0,
    });
  });

  it("refuses another workspace's file and missing uploads", async () => {
    const foreign = `workspaces/${OTHER_WS}/products/0f8fad5b-d9cb-469f-a165-70867728950e.jpg`;
    expect(await createProduct(details, [foreign])).toEqual({
      error: expect.stringMatching(/doesn't belong to your workspace/),
    });
    state.stored = null;
    expect(await createProduct(details, [UPLOAD])).toEqual({
      error: expect.stringMatching(/didn't finish uploading/),
    });
    expect(state.deleted).toEqual([]); // never deletes a file it hasn't checked
  });

  it("refuses details that break the content rules, saying why", async () => {
    const before = products().length;
    expect(await createProduct({ ...details, description: "Cures acne in 7 days" }, [])).toEqual({
      error: expect.stringMatching(/^These product details can't be used: it makes a medical/),
    });
    expect(products()).toHaveLength(before);
  });

  it("refuses and saves nothing when the content check can't run", async () => {
    const before = products().length;
    state.moderationDown = true;
    try {
      expect(await createProduct(details, [])).toEqual({ error: moderationUnavailable });
    } finally {
      state.moderationDown = false;
    }
    expect(products()).toHaveLength(before);
  });

  it("checks the form on the server too", async () => {
    expect(await createProduct({ ...details, name: "" }, [])).toEqual({
      error: "Give the product a name.",
    });
  });
});

describe("saveProduct", () => {
  const form = {
    ...details,
    name: "Vitamin C Serum 30 ml",
    benefits: ["Brighter look", ""],
    targetCustomer: "",
    painPoints: [],
    imageIds: [PHOTO_2],
  };

  it("saves the details, keeps the chosen photos and deletes the others' files", async () => {
    expect(await saveProduct(PRODUCT, form)).toBeUndefined();
    expect(products()[0]).toMatchObject({
      name: "Vitamin C Serum 30 ml",
      benefits: ["Brighter look"],
      target_customer: null,
    });
    expect(state.rpc).toEqual([
      ["save_product_images", { p_product_id: PRODUCT, p_image_ids: [PHOTO_2] }],
    ]);
    expect(state.deleted).toEqual([KEY("one")]);
    expect(state.refreshed).toBe(1);
  });

  it("refuses new words that break the rules, and keeps the old ones", async () => {
    const name = products()[0]!.name;
    expect(await saveProduct(PRODUCT, { ...form, benefits: ["Cures acne"] })).toEqual({
      error: expect.stringMatching(/can't be used/),
    });
    expect(products()[0]!.name).toBe(name);
  });

  it("can't touch another workspace's product", async () => {
    expect(await saveProduct(OTHER_PRODUCT, form)).toEqual({
      error: expect.stringMatching(/doesn't exist/),
    });
    expect(await saveProduct("not-an-id", form)).toEqual({
      error: expect.stringMatching(/doesn't exist/),
    });
    expect(state.rpc).toEqual([]);
  });
});

describe("addProductPhoto", () => {
  const upload = (key = UPLOAD) => ({
    kind: "productPhoto" as const,
    key,
    publicUrl: `https://cdn/${key}`,
  });

  it("adds the checked upload as the last photo", async () => {
    const result = await addProductPhoto(PRODUCT, upload());
    expect(result).toEqual({
      photo: { id: expect.any(String), url: `https://cdn.test/${UPLOAD}` },
    });
    expect(images().find((image) => image.storage_key === UPLOAD)).toMatchObject({
      product_id: PRODUCT,
      source: "upload",
      sort_order: 2,
    });
  });

  it("refuses a file from another workspace without deleting it", async () => {
    const foreign = `workspaces/${OTHER_WS}/products/0f8fad5b-d9cb-469f-a165-70867728950e.jpg`;
    expect(await addProductPhoto(PRODUCT, upload(foreign))).toEqual({
      error: expect.stringMatching(/doesn't belong/),
    });
    expect(state.deleted).toEqual([]);
  });
});

describe("deleteProduct", () => {
  it("deletes the product and its photo files", async () => {
    expect(await deleteProduct(PRODUCT)).toEqual({ ok: true });
    expect(products().map((row) => row.id)).toEqual([OTHER_PRODUCT]);
    expect(state.deleted.sort()).toEqual([KEY("one"), KEY("two")]);
  });
});
