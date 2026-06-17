import { useLiveQuery } from "dexie-react-hooks";
import { FormEvent, useEffect, useRef, useState } from "react";
import { db, type Character, type ImageRecord } from "../db";
import { newId } from "../lib/id";
import { useImageUrl } from "../hooks/useImageUrl";
import { useConfirm } from "../hooks/useConfirm";
import { useToast } from "../components/Toasts";
import { SkeletonCard, LoadingIndicator } from "../components/LoadingSkeleton";

const DEFAULT_ACCENTS = ["#c45c3e", "#2d6a4f", "#457b9d", "#6d597a", "#bc6c25"];

export function CharactersPage() {
  const characters = useLiveQuery(
    () => db.characters.orderBy("updatedAt").reverse().toArray(),
    [],
  );
  const [name, setName] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [accentHex, setAccentHex] = useState(DEFAULT_ACCENTS[0]!);
  const fileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    setBusy(true);
    try {
      const now = Date.now();
      const charId = newId();
      let avatarImageId: string | undefined;

      const file = fileRef.current?.files?.[0];
      if (file && file.type.startsWith("image/")) {
        avatarImageId = newId();
        await db.images.add({
          id: avatarImageId,
          blob: file,
          mimeType: file.type,
          characterId: charId,
          createdAt: now,
        });
      }

      await db.characters.add({
        id: charId,
        name: trimmed,
        subtitle: subtitle.trim() || undefined,
        description: description.trim() || undefined,
        avatarImageId,
        accentHex,
        createdAt: now,
        updatedAt: now,
      });

      setName("");
      setSubtitle("");
      setDescription("");
      if (fileRef.current) fileRef.current.value = "";
      toast(`"${trimmed}" added to your cast.`, "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed to add character.", "error");
    } finally {
      setBusy(false);
    }
  }

  const list = characters ?? [];

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-semibold text-ink">
          Characters
        </h1>
        <p className="text-muted">
          Build your cast — names, colors, optional avatar. This is your local
          character library.
        </p>
      </header>

      <form
        onSubmit={onSubmit}
        className="rounded-2xl border border-line bg-white/70 p-6 shadow-sm"
      >
        <h2 className="font-display text-lg font-semibold text-ink">
          New character
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-ink">Name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-ink outline-none ring-accent/30 focus:ring-2"
              placeholder="e.g. Mira Vale"
              required
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-ink">Subtitle</span>
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-ink outline-none ring-accent/30 focus:ring-2"
              placeholder="Optional tagline"
            />
          </label>
          <label className="block space-y-1.5 sm:col-span-2">
            <span className="text-sm font-medium text-ink">Description</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full resize-y rounded-lg border border-line bg-paper px-3 py-2 text-ink outline-none ring-accent/30 focus:ring-2"
              placeholder="Optional description or backstory"
              rows={3}
            />
          </label>
          <label className="block space-y-1.5 sm:col-span-2">
            <span className="text-sm font-medium text-ink">Accent</span>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="color"
                value={accentHex}
                onChange={(e) => setAccentHex(e.target.value)}
                className="h-10 w-14 cursor-pointer rounded border border-line bg-paper"
                aria-label="Accent color"
              />
              <div className="flex flex-wrap gap-2">
                {DEFAULT_ACCENTS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAccentHex(c)}
                    className={[
                      "h-8 w-8 rounded-full border shadow-inner transition-transform",
                      accentHex === c
                        ? "border-accent ring-2 ring-accent/40 scale-110"
                        : "border-line",
                    ].join(" ")}
                    style={{ backgroundColor: c }}
                    aria-label={`Use accent ${c}`}
                  />
                ))}
              </div>
            </div>
          </label>
          <label className="block space-y-1.5 sm:col-span-2">
            <span className="text-sm font-medium text-ink">Avatar image</span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-accent-soft file:px-3 file:py-2 file:font-medium file:text-ink hover:file:bg-accent/20"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="mt-6 rounded-xl bg-chat-you px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-50"
        >
          {busy ? "Adding…" : "Add character"}
        </button>
      </form>

      <section>
        <h2 className="font-display text-lg font-semibold text-ink">Library</h2>
        {characters === undefined ? (
          <div className="mt-4">
            <LoadingIndicator label="Loading characters…" />
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <SkeletonCard />
              <SkeletonCard />
            </div>
          </div>
        ) : list.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-line bg-white/40 p-8 text-center">
            <p className="text-muted">No characters yet — create one above.</p>
            <p className="mt-2 text-xs text-muted/80">
              Characters are the voices in your scripts. Each one gets a name, a
              color, and an optional avatar.
            </p>
          </div>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {list.map((c) => (
              <CharacterLibraryCard key={c.id} character={c} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function CharacterLibraryCard({ character }: { character: Character }) {
  const [editing, setEditing] = useState(false);
  const { toast } = useToast();
  const avatar = useLiveQuery(
    async (): Promise<ImageRecord | undefined> => {
      if (!character.avatarImageId) return undefined;
      return db.images.get(character.avatarImageId);
    },
    [character.avatarImageId],
  );
  const avatarUrl = useImageUrl(avatar?.blob);

  return (
    <li className="lift-hover rounded-2xl border border-line bg-white/80 p-4 shadow-sm">
      <div className="flex gap-4">
        <div
          className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-paper-dim"
          style={{
            boxShadow: `inset 0 0 0 2px ${character.accentHex}33`,
          }}
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={`${character.name} avatar`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center font-display text-xl font-semibold text-muted"
              style={{ color: character.accentHex }}
            >
              {character.name.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-3 w-3 rounded-full"
              style={{ backgroundColor: character.accentHex }}
              aria-hidden="true"
            />
            <p className="font-display text-lg font-semibold leading-tight text-ink">
              {character.name}
            </p>
          </div>
          {character.subtitle ? (
            <p className="mt-1 truncate text-sm text-muted">
              {character.subtitle}
            </p>
          ) : null}
          {character.description ? (
            <p className="mt-1 line-clamp-2 text-xs text-muted/80">
              {character.description}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="text-sm font-medium text-accent underline-offset-2 hover:underline"
            >
              {editing ? "Close editor" : "Edit"}
            </button>
            <DeleteCharacterButton character={character} />
          </div>
        </div>
      </div>
      {editing ? (
        <CharacterEditForm
          character={character}
          onSaved={() => {
            setEditing(false);
            toast("Character updated.", "success");
          }}
        />
      ) : null}
    </li>
  );
}

function CharacterEditForm({
  character,
  onSaved,
}: {
  character: Character;
  onSaved: () => void;
}) {
  const [name, setName] = useState(character.name);
  const [subtitle, setSubtitle] = useState(character.subtitle ?? "");
  const [description, setDescription] = useState(character.description ?? "");
  const [accentHex, setAccentHex] = useState(character.accentHex);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setName(character.name);
    setSubtitle(character.subtitle ?? "");
    setDescription(character.description ?? "");
    setAccentHex(character.accentHex);
  }, [
    character.id,
    character.name,
    character.subtitle,
    character.description,
    character.accentHex,
  ]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    setBusy(true);
    try {
      const now = Date.now();
      const file = fileRef.current?.files?.[0];
      let nextAvatarId = character.avatarImageId;

      if (file?.type.startsWith("image/")) {
        const newImgId = newId();
        await db.transaction("rw", db.characters, db.images, async () => {
          if (character.avatarImageId) {
            await db.images.delete(character.avatarImageId);
          }
          await db.images.add({
            id: newImgId,
            blob: file,
            mimeType: file.type,
            characterId: character.id,
            createdAt: now,
          });
          nextAvatarId = newImgId;
        });
      }

      await db.characters.update(character.id, {
        name: trimmed,
        subtitle: subtitle.trim() || undefined,
        description: description.trim() || undefined,
        accentHex,
        avatarImageId: nextAvatarId,
        updatedAt: now,
      });

      if (fileRef.current) fileRef.current.value = "";
      onSaved();
    } catch (e) {
      toast(
        e instanceof Error ? e.message : "Failed to save changes.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 border-t border-line pt-4">
      <p className="text-sm font-medium text-ink">Edit details</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-ink">Name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-ink outline-none ring-accent/30 focus:ring-2"
            required
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-ink">Subtitle</span>
          <input
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-ink outline-none ring-accent/30 focus:ring-2"
            placeholder="Optional"
          />
        </label>
        <label className="block space-y-1.5 sm:col-span-2">
          <span className="text-sm font-medium text-ink">Description</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full resize-y rounded-lg border border-line bg-paper px-3 py-2 text-ink outline-none ring-accent/30 focus:ring-2"
            placeholder="Optional description or backstory"
            rows={3}
          />
        </label>
        <label className="block space-y-1.5 sm:col-span-2">
          <span className="text-sm font-medium text-ink">Accent</span>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="color"
              value={accentHex}
              onChange={(e) => setAccentHex(e.target.value)}
              className="h-10 w-14 cursor-pointer rounded border border-line bg-paper"
              aria-label="Accent color"
            />
            <div className="flex flex-wrap gap-2">
              {DEFAULT_ACCENTS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAccentHex(c)}
                  className={[
                    "h-8 w-8 rounded-full border shadow-inner transition-transform",
                    accentHex === c
                      ? "border-accent ring-2 ring-accent/40 scale-110"
                      : "border-line",
                  ].join(" ")}
                  style={{ backgroundColor: c }}
                  aria-label={`Use accent ${c}`}
                />
              ))}
            </div>
          </div>
        </label>
        <label className="block space-y-1.5 sm:col-span-2">
          <span className="text-sm font-medium text-ink">Replace avatar</span>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-accent-soft file:px-3 file:py-2 file:font-medium file:text-ink hover:file:bg-accent/20"
          />
          <span className="text-xs text-muted">
            Leave empty to keep the current image.
          </span>
        </label>
      </div>
      <button
        type="submit"
        disabled={busy}
        className="mt-4 rounded-xl bg-chat-you px-5 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-50"
      >
        {busy ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

function DeleteCharacterButton({ character }: { character: Character }) {
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const { confirm, confirmDialog } = useConfirm();

  async function remove() {
    const ok = await confirm({
      title: `Delete "${character.name}"?`,
      message:
        "Messages in chat that use this character will lose the speaker link if you proceed.",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;

    setBusy(true);
    try {
      const imgs = await db.images
        .where({ characterId: character.id })
        .toArray();
      await db.transaction("rw", db.characters, db.images, db.messages, async () => {
        await db.messages.where({ characterId: character.id }).delete();
        if (character.avatarImageId) {
          await db.images.delete(character.avatarImageId);
        }
        for (const img of imgs) {
          await db.images.delete(img.id);
        }
        await db.characters.delete(character.id);
      });
      toast(`"${character.name}" deleted.`, "info");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed to delete.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {confirmDialog}
      <button
        type="button"
        onClick={() => void remove()}
        disabled={busy}
        className="text-sm font-medium text-accent underline-offset-2 hover:underline disabled:opacity-50"
      >
        {busy ? "Deleting…" : "Delete"}
      </button>
    </>
  );
}
