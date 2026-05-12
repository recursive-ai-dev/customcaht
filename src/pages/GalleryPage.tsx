import { useLiveQuery } from "dexie-react-hooks";
import { FormEvent, useMemo, useRef, useState } from "react";
import { db } from "../db";
import { newId } from "../lib/id";
import { useImageUrl } from "../hooks/useImageUrl";

export function GalleryPage() {
  const images = useLiveQuery(() => db.images.orderBy("createdAt").reverse().toArray(), []);
  const characters = useLiveQuery(() => db.characters.toArray(), []);
  const [filterCharacterId, setFilterCharacterId] = useState<string>("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState("");
  const [assignTo, setAssignTo] = useState<string>("");

  const characterById = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of characters ?? []) m.set(c.id, c.name);
    return m;
  }, [characters]);

  const filtered = useMemo(() => {
    const list = images ?? [];
    if (!filterCharacterId) return list;
    return list.filter((i) => i.characterId === filterCharacterId);
  }, [images, filterCharacterId]);

  async function onUpload(e: FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;

    const now = Date.now();
    const id = newId();
    const characterId = assignTo || undefined;

    await db.images.add({
      id,
      blob: file,
      mimeType: file.type,
      characterId,
      caption: caption.trim() || undefined,
      createdAt: now,
    });

    setCaption("");
    setAssignTo("");
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-semibold text-ink">Gallery</h1>
        <p className="text-muted">
          Images live in IndexedDB on this device. Filter by character or scroll the full
          archive.
        </p>
      </header>

      <form
        onSubmit={onUpload}
        className="rounded-2xl border border-line bg-white/70 p-6 shadow-sm"
      >
        <h2 className="font-display text-lg font-semibold text-ink">Upload</h2>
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
            <span className="text-sm font-medium text-ink">Tag to character</span>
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

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-ink">Archive</h2>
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

        {filtered.length === 0 ? (
          <p className="text-muted">No images yet — upload one above.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {filtered.map((img) => (
              <GalleryTile
                key={img.id}
                image={img}
                characterName={img.characterId ? characterById.get(img.characterId) : undefined}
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

  async function remove() {
    if (!confirm("Remove this image from the gallery?")) return;
    setBusy(true);
    try {
      await db.images.delete(image.id);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="group lift-hover overflow-hidden rounded-xl border border-line bg-white shadow-sm">
      <div className="relative aspect-square overflow-hidden bg-paper-dim">
        {url ? (
          <img
            src={url}
            alt={image.caption ?? "Gallery image"}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          />
        ) : null}
      </div>
      <div className="space-y-1 p-2">
        {characterName ? (
          <p className="truncate text-xs font-medium text-accent">{characterName}</p>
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
          Remove
        </button>
      </div>
    </li>
  );
}
