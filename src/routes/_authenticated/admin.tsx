import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  listItemsAdmin,
  upsertItem,
  deleteItem,
  getItemForEdit,
} from "@/lib/items.functions";
import { toast } from "sonner";
import { Plus, Trash2, Pencil, Upload, X } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [{ title: "Admin — Modmunity" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminPage,
});

type EditorState = { mode: "closed" } | { mode: "new" } | { mode: "edit"; id: string };

function AdminPage() {
  const qc = useQueryClient();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [editor, setEditor] = useState<EditorState>({ mode: "closed" });

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setIsAdmin(false);
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id);
      setIsAdmin(!!roles?.some((r) => r.role === "admin"));
    });
  }, []);

  const { data: items, isLoading } = useQuery({
    queryKey: ["admin-items"],
    queryFn: () => listItemsAdmin(),
    enabled: isAdmin === true,
  });

  if (isAdmin === null) {
    return <div className="mx-auto max-w-7xl px-6 py-16 text-muted-foreground">Loading…</div>;
  }
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="border border-primary p-8 slash-bg">
          <div className="text-xs uppercase tracking-[0.3em] text-primary">// access denied</div>
          <h1 className="font-display text-4xl mt-2">Not an admin</h1>
          <p className="mt-2 text-muted-foreground">
            Your account exists but doesn't have admin rights.
          </p>
        </div>
      </div>
    );
  }

  async function handleDelete(id: string, title: string) {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    try {
      await deleteItem({ data: { id } });
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["admin-items"] });
      qc.invalidateQueries({ queryKey: ["items"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <div className="flex items-end justify-between border-b border-hairline pb-6 mb-8">
        <div>
          <div className="text-xs uppercase tracking-[0.3em] text-primary">// control panel</div>
          <h1 className="font-display text-5xl mt-2">Admin</h1>
          <p className="mt-2 text-muted-foreground">Manage games and mods in the archive.</p>
        </div>
        <button
          onClick={() => setEditor({ mode: "new" })}
          className="border border-primary bg-primary text-primary-foreground px-5 py-3 text-xs font-semibold uppercase tracking-[0.25em] inline-flex items-center gap-2 hover:bg-background hover:text-primary transition-colors"
        >
          <Plus className="h-4 w-4" /> New release
        </button>
      </div>

      {isLoading ? (
        <div className="text-muted-foreground">Loading…</div>
      ) : items && items.length > 0 ? (
        <div className="border border-hairline">
          <table className="w-full text-sm">
            <thead className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
              <tr className="border-b border-hairline">
                <th className="text-left p-3">Title</th>
                <th className="text-left p-3">Type</th>
                <th className="text-left p-3">Version</th>
                <th className="text-left p-3">Author</th>
                <th className="text-left p-3">Added</th>
                <th className="text-right p-3">DL</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id} className="border-b border-hairline hover:bg-surface">
                  <td className="p-3 font-medium">{it.title}</td>
                  <td className="p-3">
                    <span className="text-[10px] uppercase tracking-[0.25em] bg-primary/15 text-primary px-2 py-1">
                      {it.type}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-xs">{it.version ?? "—"}</td>
                  <td className="p-3 text-muted-foreground">{it.author ?? "—"}</td>
                  <td className="p-3 text-muted-foreground font-mono text-xs">
                    {new Date(it.created_at).toLocaleDateString()}
                  </td>
                  <td className="p-3 text-right font-mono">{it.download_count}</td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => setEditor({ mode: "edit", id: it.id })}
                        className="border border-hairline hover:border-primary p-2"
                        title="Edit"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => handleDelete(it.id, it.title)}
                        className="border border-hairline hover:border-primary hover:text-primary p-2"
                        title="Delete"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="border border-hairline slash-bg p-12 text-center">
          <div className="font-display text-2xl">No releases yet</div>
          <p className="mt-2 text-sm text-muted-foreground">Upload your first game or mod.</p>
        </div>
      )}

      {editor.mode !== "closed" && (
        <ItemEditor
          key={editor.mode === "edit" ? editor.id : "new"}
          editingId={editor.mode === "edit" ? editor.id : null}
          onClose={() => setEditor({ mode: "closed" })}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ["admin-items"] });
            qc.invalidateQueries({ queryKey: ["items"] });
            setEditor({ mode: "closed" });
          }}
        />
      )}
    </div>
  );
}

type ImgRow = { image_url: string; caption: string };

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

function ItemEditor({
  editingId,
  onClose,
  onSaved,
}: {
  editingId: string | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    type: "mod" as "game" | "mod",
    title: "",
    slug: "",
    tagline: "",
    description: "",
    notes: "",
    version: "",
    author: "",
    cover_image_url: "",
    download_url: "",
    file_size_bytes: 0,
  });
  const [images, setImages] = useState<ImgRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(!editingId);

  useEffect(() => {
    if (!editingId) return;
    getItemForEdit({ data: { id: editingId } }).then((it) => {
      setForm({
        type: it.type,
        title: it.title,
        slug: it.slug,
        tagline: it.tagline ?? "",
        description: it.description ?? "",
        notes: it.notes ?? "",
        version: it.version ?? "",
        author: it.author ?? "",
        cover_image_url: it.cover_image_url ?? "",
        download_url: it.download_url ?? "",
        file_size_bytes: it.file_size_bytes ?? 0,
      });
      setImages(
        it.images.map((i) => ({ image_url: i.image_url, caption: i.caption ?? "" })),
      );
      setLoaded(true);
    });
  }, [editingId]);

  async function uploadTo(bucket: "mod-images" | "mod-files", file: File) {
    const ext = file.name.split(".").pop() ?? "bin";
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file, {
      cacheControl: "3600",
      upsert: false,
    });
    if (error) throw error;
    return `${bucket}/${path}`;
  }

  async function onCoverUpload(file: File) {
    setUploading("cover");
    try {
      const p = await uploadTo("mod-images", file);
      setForm((f) => ({ ...f, cover_image_url: p }));
      toast.success("Cover uploaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(null);
    }
  }

  async function onGalleryUpload(files: FileList | null) {
    if (!files?.length) return;
    setUploading("gallery");
    try {
      const uploaded: ImgRow[] = [];
      for (const file of Array.from(files)) {
        const p = await uploadTo("mod-images", file);
        uploaded.push({ image_url: p, caption: "" });
      }
      setImages((prev) => [...prev, ...uploaded]);
      toast.success(`${uploaded.length} image(s) added`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(null);
    }
  }

  async function onFileUpload(file: File) {
    setUploading("file");
    try {
      const p = await uploadTo("mod-files", file);
      setForm((f) => ({ ...f, download_url: p, file_size_bytes: file.size }));
      toast.success("File uploaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(null);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await upsertItem({
        data: {
          id: editingId ?? undefined,
          type: form.type,
          title: form.title,
          slug: form.slug || slugify(form.title),
          tagline: form.tagline || null,
          description: form.description || null,
          notes: form.notes || null,
          version: form.version || null,
          author: form.author || null,
          cover_image_url: form.cover_image_url || null,
          download_url: form.download_url || null,
          file_size_bytes: form.file_size_bytes || null,
          images: images.filter((i) => i.image_url),
        },
      });
      toast.success(editingId ? "Updated" : "Created");
      onSaved();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-background/90 backdrop-blur-sm overflow-y-auto">
      <div className="min-h-screen p-4 md:p-10">
        <div className="mx-auto max-w-4xl border border-hairline bg-background">
          <div className="sticky top-0 bg-background border-b border-hairline p-4 flex items-center justify-between z-10">
            <div>
              <div className="text-xs uppercase tracking-[0.3em] text-primary">
                // {editingId ? "editing" : "new release"}
              </div>
              <div className="font-display text-2xl">{form.title || "Untitled"}</div>
            </div>
            <button
              onClick={onClose}
              className="border border-hairline hover:border-primary p-2"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {!loaded ? (
            <div className="p-10 text-muted-foreground">Loading…</div>
          ) : (
            <form onSubmit={save} className="p-6 space-y-6">
              <div className="grid md:grid-cols-2 gap-4">
                <Field label="Type">
                  <div className="flex border border-hairline w-fit">
                    {(["mod", "game"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setForm({ ...form, type: t })}
                        className={`px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] ${
                          form.type === t
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="Version">
                  <TextInput
                    value={form.version}
                    onChange={(v) => setForm({ ...form, version: v })}
                    placeholder="1.0.0"
                  />
                </Field>
              </div>

              <Field label="Title">
                <TextInput
                  value={form.title}
                  onChange={(v) =>
                    setForm({
                      ...form,
                      title: v,
                      slug: editingId ? form.slug : slugify(v),
                    })
                  }
                  required
                />
              </Field>

              <Field label="Slug (URL)">
                <TextInput
                  value={form.slug}
                  onChange={(v) => setForm({ ...form, slug: slugify(v) })}
                  placeholder="my-cool-mod"
                  required
                />
              </Field>

              <Field label="Tagline">
                <TextInput
                  value={form.tagline}
                  onChange={(v) => setForm({ ...form, tagline: v })}
                  placeholder="One-line pitch"
                />
              </Field>

              <Field label="Author">
                <TextInput
                  value={form.author}
                  onChange={(v) => setForm({ ...form, author: v })}
                />
              </Field>

              <Field label="Description">
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={5}
                  className="w-full bg-surface border border-hairline focus:border-primary outline-none px-3 py-3 text-sm"
                />
              </Field>

              <Field label="Release notes / patch notes">
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={5}
                  className="w-full bg-surface border border-hairline focus:border-primary outline-none px-3 py-3 text-sm font-mono"
                  placeholder="- Added new weapons&#10;- Fixed crash on load"
                />
              </Field>

              {/* Cover */}
              <Field label="Cover image">
                <div className="flex items-center gap-4">
                  {form.cover_image_url && (
                    <div className="border border-hairline w-24 h-16 bg-surface flex items-center justify-center text-[9px] text-muted-foreground font-mono truncate p-1">
                      {form.cover_image_url.split("/").pop()}
                    </div>
                  )}
                  <label className="border border-hairline hover:border-primary cursor-pointer px-4 py-3 text-xs uppercase tracking-[0.25em] inline-flex items-center gap-2">
                    <Upload className="h-3 w-3" />
                    {uploading === "cover"
                      ? "Uploading…"
                      : form.cover_image_url
                        ? "Replace cover"
                        : "Upload cover"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && onCoverUpload(e.target.files[0])}
                    />
                  </label>
                </div>
              </Field>

              {/* Gallery */}
              <Field label={`Gallery (${images.length})`}>
                <div className="space-y-2">
                  {images.map((img, idx) => (
                    <div key={idx} className="flex items-center gap-2 border border-hairline p-2">
                      <div className="text-[10px] font-mono text-muted-foreground w-6">
                        #{idx + 1}
                      </div>
                      <div className="flex-1 text-xs font-mono text-muted-foreground truncate">
                        {img.image_url.split("/").pop()}
                      </div>
                      <input
                        placeholder="Caption"
                        value={img.caption}
                        onChange={(e) => {
                          const copy = [...images];
                          copy[idx] = { ...copy[idx], caption: e.target.value };
                          setImages(copy);
                        }}
                        className="bg-transparent border border-hairline focus:border-primary outline-none px-2 py-1 text-xs w-40"
                      />
                      <button
                        type="button"
                        onClick={() => setImages(images.filter((_, i) => i !== idx))}
                        className="border border-hairline hover:border-primary p-1"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  <label className="border border-hairline hover:border-primary cursor-pointer px-4 py-3 text-xs uppercase tracking-[0.25em] inline-flex items-center gap-2">
                    <Upload className="h-3 w-3" />
                    {uploading === "gallery" ? "Uploading…" : "Add screenshots"}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        onGalleryUpload(e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              </Field>

              {/* Download */}
              <Field label="Downloadable file">
                <div className="flex items-center gap-4 flex-wrap">
                  {form.download_url && (
                    <div className="border border-hairline px-3 py-2 text-xs font-mono text-muted-foreground truncate max-w-xs">
                      {form.download_url.split("/").pop()}
                      {form.file_size_bytes ? ` — ${(form.file_size_bytes / 1024 / 1024).toFixed(1)} MB` : ""}
                    </div>
                  )}
                  <label className="border border-hairline hover:border-primary cursor-pointer px-4 py-3 text-xs uppercase tracking-[0.25em] inline-flex items-center gap-2">
                    <Upload className="h-3 w-3" />
                    {uploading === "file"
                      ? "Uploading…"
                      : form.download_url
                        ? "Replace file"
                        : "Upload file"}
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && onFileUpload(e.target.files[0])}
                    />
                  </label>
                </div>
              </Field>

              <div className="flex items-center justify-end gap-3 border-t border-hairline pt-6">
                <button
                  type="button"
                  onClick={onClose}
                  className="border border-hairline px-5 py-3 text-xs font-semibold uppercase tracking-[0.25em] hover:border-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !!uploading}
                  className="border border-primary bg-primary text-primary-foreground px-5 py-3 text-xs font-semibold uppercase tracking-[0.25em] hover:bg-background hover:text-primary transition-colors disabled:opacity-50"
                >
                  {saving ? "Saving…" : editingId ? "Save changes" : "Publish"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
        {label}
      </span>
      <div className="mt-2">{children}</div>
    </label>
  );
}

function TextInput({
  value,
  onChange,
  placeholder,
  required,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      className="w-full bg-surface border border-hairline focus:border-primary outline-none px-3 py-3 text-sm"
    />
  );
}
