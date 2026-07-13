import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

function publicClient() {
  const url = process.env.SUPABASE_URL!;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY!;
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export type Item = Database["public"]["Tables"]["items"]["Row"];
export type ItemImage = Database["public"]["Tables"]["item_images"]["Row"];

async function signStoragePath(
  supabase: ReturnType<typeof publicClient>,
  path: string | null | undefined,
): Promise<string | null> {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const [bucket, ...rest] = path.split("/");
  const key = rest.join("/");
  if (!bucket || !key) return null;
  const { data } = await supabase.storage.from(bucket).createSignedUrl(key, 60 * 60);
  return data?.signedUrl ?? null;
}

export const listItems = createServerFn({ method: "GET" })
  .inputValidator((raw: unknown) =>
    z
      .object({
        q: z.string().optional().default(""),
        type: z.enum(["game", "mod", "all"]).optional().default("all"),
      })
      .parse(raw ?? {}),
  )
  .handler(async ({ data }) => {
    const supabase = publicClient();
    let query = supabase
      .from("items")
      .select("id,type,title,slug,tagline,author,version,cover_image_url,created_at,download_count")
      .order("created_at", { ascending: false });

    if (data.type !== "all") query = query.eq("type", data.type);
    if (data.q.trim()) {
      const like = `%${data.q.trim()}%`;
      query = query.or(
        `title.ilike.${like},tagline.ilike.${like},description.ilike.${like},author.ilike.${like}`,
      );
    }
    const { data: rows, error } = await query.limit(200);
    if (error) throw new Error(error.message);

    const withCovers = await Promise.all(
      (rows ?? []).map(async (r) => ({
        ...r,
        cover_image_url: await signStoragePath(supabase, r.cover_image_url),
      })),
    );
    return withCovers;
  });

export const getItemBySlug = createServerFn({ method: "GET" })
  .inputValidator((raw: unknown) => z.object({ slug: z.string().min(1) }).parse(raw))
  .handler(async ({ data }) => {
    const supabase = publicClient();
    const { data: item, error } = await supabase
      .from("items")
      .select("*")
      .eq("slug", data.slug)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!item) return null;
    const { data: images } = await supabase
      .from("item_images")
      .select("*")
      .eq("item_id", item.id)
      .order("sort_order", { ascending: true });

    const cover = await signStoragePath(supabase, item.cover_image_url);
    const signedImages = await Promise.all(
      (images ?? []).map(async (img) => ({
        ...img,
        image_url: (await signStoragePath(supabase, img.image_url)) ?? img.image_url,
      })),
    );
    return { ...item, cover_image_url: cover, images: signedImages };
  });

export const getDownloadUrl = createServerFn({ method: "POST" })
  .inputValidator((raw: unknown) => z.object({ id: z.string().uuid() }).parse(raw))
  .handler(async ({ data }) => {
    const supabase = publicClient();
    const { data: item, error } = await supabase
      .from("items")
      .select("download_url")
      .eq("id", data.id)
      .maybeSingle();
    if (error || !item?.download_url) throw new Error("Not available");
    // Increment counter (best-effort, service-agnostic; skipped since anon can't update)
    const url = await signStoragePath(supabase, item.download_url);
    return { url };
  });

const upsertSchema = z.object({
  id: z.string().uuid().optional(),
  type: z.enum(["game", "mod"]),
  title: z.string().min(1).max(200),
  slug: z
    .string()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "lowercase letters, numbers, and dashes only"),
  tagline: z.string().max(300).optional().nullable(),
  description: z.string().max(20000).optional().nullable(),
  notes: z.string().max(20000).optional().nullable(),
  version: z.string().max(60).optional().nullable(),
  author: z.string().max(120).optional().nullable(),
  cover_image_url: z.string().max(500).optional().nullable(),
  download_url: z.string().max(500).optional().nullable(),
  file_size_bytes: z.number().int().nonnegative().optional().nullable(),
  parent_game_id: z.string().uuid().optional().nullable(),
  images: z
    .array(
      z.object({
        image_url: z.string().min(1).max(500),
        caption: z.string().max(200).optional().nullable(),
      }),
    )
    .max(20)
    .optional()
    .default([]),
});

export const upsertItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => upsertSchema.parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const payload = {
      type: data.type,
      title: data.title,
      slug: data.slug,
      tagline: data.tagline ?? null,
      description: data.description ?? null,
      notes: data.notes ?? null,
      version: data.version ?? null,
      author: data.author ?? null,
      cover_image_url: data.cover_image_url ?? null,
      download_url: data.download_url ?? null,
      file_size_bytes: data.file_size_bytes ?? null,
      parent_game_id: data.parent_game_id ?? null,
      created_by: userId,
    };

    let itemId = data.id;
    if (itemId) {
      const { error } = await supabase.from("items").update(payload).eq("id", itemId);
      if (error) throw new Error(error.message);
    } else {
      const { data: inserted, error } = await supabase
        .from("items")
        .insert(payload)
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      itemId = inserted.id;
    }

    // Replace images
    await supabase.from("item_images").delete().eq("item_id", itemId!);
    if (data.images.length) {
      const rows = data.images.map((img, idx) => ({
        item_id: itemId!,
        image_url: img.image_url,
        caption: img.caption ?? null,
        sort_order: idx,
      }));
      const { error } = await supabase.from("item_images").insert(rows);
      if (error) throw new Error(error.message);
    }

    return { id: itemId! };
  });

export const deleteItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("items").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listItemsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("items")
      .select("id,type,title,slug,version,author,created_at,download_count")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const getItemForEdit = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { data: item, error } = await context.supabase
      .from("items")
      .select("*")
      .eq("id", data.id)
      .single();
    if (error) throw new Error(error.message);
    const { data: images } = await context.supabase
      .from("item_images")
      .select("*")
      .eq("item_id", data.id)
      .order("sort_order", { ascending: true });
    return { ...item, images: images ?? [] };
  });
