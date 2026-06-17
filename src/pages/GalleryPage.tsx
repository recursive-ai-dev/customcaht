import { useLiveQuery } from "dexie-react-hooks";
import { FormEvent, useMemo, useRef, useState, type DragEvent } from "react";
import { db } from "../db";
import { newId } from "../lib/id";
import { useImageUrl } from "../hooks/useImageUrl";
import { useToast } from "../components/Toasts";
import { useConfirm } from "../hooks/useConfirm";
import { ImageLightbox } from "../components/ImageLightbox";
import { LoadingIndicator, SkeletonGrid } from "../components/LoadingSkeleton";

export function GalleryPage() {
  const images = useLiveQuery(
    () => db.images.orderBy("createdAt").reverse().toArray(),
    [],
  );
  const characters = useLiveQuery(() => db.characters.toArray(), []);
  const [filterCharacterId, setFilterCharacterId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState("");
  const [assignTo, setAssignTo] = useState<string>("");
  const [dragActive, setDragActive] = useState(false);
  const { toast } = useToast();

  const characterById = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of characters ?? []) m.set(c.id, c.name);
    return m;
  }, [characters]);

  const filtered = useMemo(() => {
    let list = images ?? [];
    if (filterCharacterId) {
      list = list.filter((i) => i.characterId === filterCharacterId);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (i) =>
          (i.caption?.toLowerCase().includes(q) ?? false) ||
          (i.tags?.toLowerCase().includes(q) ?? false),
      );
    }
    return list;
  }, [images, filterCharacterId, searchQuery]);

  async function uploadFile(file: File, characterId?: string, captionText?: string) {
    if (!file.type.startsWith("image/")) {
      toast("Only image files are supported.", "error");
      return;
    }
    const now = Date.now();
    const id = newId();
    try {
      await db.images.add({
        id,
        blob: file,
        mimeType: file.type,
        characterId: characterId || undefined,
        caption: captionText?.trim() || undefined,
        createdAt: now,
      });
      toast("Image saved to gallery.", "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Upload failed.", "error");
    }
  }

  async function onUpload(e: FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    await uploadFile(file, assignTo || undefined, caption || undefined);
    setCaption("");
    setAssignTo("");
    if (fileRef.current) fileRef.current.value = "";
  }

  function onDragOver(e: DragEvent) {
    e.preventDefault();
    setDragActive(true);
  }

  function onDragLeave(e: DragEvent) {
    e.preventDefault();
    setDragActive(false);
  }

  async function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragActive(false);
    const files = e.dataTransfer.files;
    for (let i = 0; i < files.length; i++) {
      const file = files[i]!;
      await uploadFile(file, assignTo || undefined);
    }
  }

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-semibold text-ink">Gallery</h1>
        <p className="text-muted">
          Images live in IndexedDB on this device. Filter by character or scroll
          the full archive.
        </p>
      </header>

      {/* Drop zone wrapper */}
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={[
          "rounded-2xl border-2 border-dashed transition-colors",
          dragActive
            ? "border-accent bg-accent-soft/20"
            : "border-transparent",
        ].join(" ")}
      >
        <form
          onSubmit={onUpload}
          className={[
            "rounded-2xl border border-line bg-white/70 p-6 shadow-sm",
            dragActive ? "bg-accent-soft/10" : "",
          ].join(" ")}
        >
          <h2 className="font-display text-lg font-semibold text-ink">Upload</h2>
          <p className="mt-1 text-xs text-muted">
            {dragActive
              ? "Drop images here to upload"
              : "Drag & drop images here, or use the file picker below"}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-sm font-medium text-ink">Image file</span>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                required
                className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-accent-soft file:px-3 file:py-2 file:font-medium file:text-ink hover:file:bg-accent/20"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-ink">Caption</span>
              <input
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-ink outline-none ring-accent/30 focus:ring-2"
                placeholder="Optional"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-ink">
                Tag to character
              </span>
              <select
                value={assignTo}
                onChange={(e) => setAssignTo(e.target.value)}
                className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-ink outline-none ring-accent/30 focus:ring-2"
              >
                <option value="">None</option>
                {(characters ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button
            type="submit"
            className="mt-6 rounded-xl bg-chat-you px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
          >
            Save to gallery
          </button>
        </form>
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-ink">
            Archive
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-muted">
              <span>Search</span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="rounded-lg border border-line bg-paper px-3 py-1.5 text-sm text-ink"
                placeholder="Caption…"
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-muted">
              <span>Filter</span>
              <select
                value={filterCharacterId}
                onChange={(e) => setFilterCharacterId(e.target.value)}
                className="rounded-lg border border-line bg-paper px-3 py-1.5 text-ink"
              >
                <option value="">All images</option>
                {(characters ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {images === undefined ? (
          <div>
            <LoadingIndicator label="Loading gallery…" />
            <SkeletonGrid count={8} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white/40 p-8 text-center">
            <p className="text-muted">
              {searchQuery || filterCharacterId
                ? "No images match your filter."
                : "No images yet — upload one above."}
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {filtered.map((img) => (
              <GalleryTile
                key={img.id}
                image={img}
                characterName={
                  img.characterId
                    ? characterById.get(img.characterId)
                    : undefined
                }
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function GalleryTile({
  image,
  characterName,
}: {
  image: import("../db").ImageRecord;
  characterName?: string;
}) {
  const url = useImageUrl(image.blob);
  const [busy, setBusy] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const { toast } = useToast();
  const { confirm, confirmDialog } = useConfirm();

  async function remove() {
    const ok = await confirm({
      title: "Remove image?",
      message: "This image will be permanently deleted from the gallery.",
      confirmLabel: "Remove",
      destructive: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await db.images.delete(image.id);
      toast("Image removed.", "info");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed to remove.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {confirmDialog}
      {lightboxOpen && url ? (
        <ImageLightbox
          src={url}
          alt={image.caption ?? "Gallery image"}
          caption={image.caption}
          onClose={() => setLightboxOpen(false)}
        />
      ) : null}
      <li className="group lift-hover overflow-hidden rounded-xl border border-line bg-white shadow-sm">
        <div
          className="relative cursor-zoom-in aspect-square overflow-hidden bg-paper-dim"
          onClick={() => setLightboxOpen(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setLightboxOpen(true);
            }
          }}
          aria-label={`View ${image.caption ?? "image"} full size`}
        >
          {url ? (
            <img
              src={url}
              alt={image.caption ?? "Gallery image"}
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
              loading="lazy"
            />
          ) : null}
        </div>
        <div className="space-y-1 p-2">
          {characterName ? (
            <p className="truncate text-xs font-medium text-accent">
              {characterName}
            </p>
          ) : (
            <p className="text-xs text-muted">Untagged</p>
          )}
          {image.caption ? (
            <p className="line-clamp-2 text-xs text-muted">{image.caption}</p>
          ) : null}
          <button
            type="button"
            onClick={remove}
            disabled={busy}
            className="text-xs font-medium text-accent underline-offset-2 hover:underline disabled:opacity-50"
          >
            {busy ? "Removing…" : "Remove"}
          </button>
        </div>
      </li>
    </>
  );
}
