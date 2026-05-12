import { useLiveQuery } from "dexie-react-hooks";
import { FormEvent, useEffect, useRef, useState } from "react";
import { db, type Character, type ImageRecord } from "../db";
import { newId } from "../lib/id";
import { useImageUrl } from "../hooks/useImageUrl";

const DEFAULT_ACCENTS = ["#c45c3e", "#2d6a4f", "#457b9d", "#6d597a", "#bc6c25"];

export function CharactersPage() {
  const characters = useLiveQuery(() => db.characters.orderBy("updatedAt").reverse().toArray(), []);
  const [name, setName] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [accentHex, setAccentHex] = useState(DEFAULT_ACCENTS[0]!);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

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
      avatarImageId,
      accentHex,
      createdAt: now,
      updatedAt: now,
    });

    setName("");
    setSubtitle("");
    if (fileRef.current) fileRef.current.value = "";
  }

  const list = characters ?? [];

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-semibold text-ink">Characters</h1>
        <p className="text-muted">
          Build your cast — names, colors, optional avatar. This is your local character
          library (offline “shop” is just organized browsing here).
        </p>
      </header>

      <form
        onSubmit={onSubmit}
        className="rounded-2xl border border-line bg-white/70 p-6 shadow-sm"
      >
        <h2 className="font-display text-lg font-semibold text-ink">New character</h2>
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
                    className="h-8 w-8 rounded-full border border-line shadow-inner"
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
          className="mt-6 rounded-xl bg-chat-you px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
        >
          Add character
        </button>
      </form>

      <section>
        <h2 className="font-display text-lg font-semibold text-ink">Library</h2>
        {list.length === 0 ? (
          <p className="mt-4 text-muted">No characters yet — create one above.</p>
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
          style={{ boxShadow: `inset 0 0 0 2px ${character.accentHex}33` }}
        >
          {avatarUrl ? (
            <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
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
          <p className="font-display text-lg font-semibold leading-tight text-ink">
            {character.name}
          </p>
          {character.subtitle ? (
            <p className="mt-1 truncate text-sm text-muted">{character.subtitle}</p>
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
        <CharacterEditForm character={character} onSaved={() => setEditing(false)} />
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
  const [accentHex, setAccentHex] = useState(character.accentHex);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setName(character.name);
    setSubtitle(character.subtitle ?? "");
    setAccentHex(character.accentHex);
  }, [
    character.id,
    character.name,
    character.subtitle,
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
        accentHex,
        avatarImageId: nextAvatarId,
        updatedAt: now,
      });

      if (fileRef.current) fileRef.current.value = "";
      onSaved();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mt-4 border-t border-line pt-4"
    >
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
          <span className="text-sm font-medium text-ink">Accent</span>
          <input
            type="color"
            value={accentHex}
            onChange={(e) => setAccentHex(e.target.value)}
            className="h-10 w-14 cursor-pointer rounded border border-line bg-paper"
            aria-label="Accent color"
          />
        </label>
        <label className="block space-y-1.5 sm:col-span-2">
          <span className="text-sm font-medium text-ink">Replace avatar</span>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-accent-soft file:px-3 file:py-2 file:font-medium file:text-ink hover:file:bg-accent/20"
          />
          <span className="text-xs text-muted">Leave empty to keep the current image.</span>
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

  async function remove() {
    if (
      !confirm(
        `Delete “${character.name}”? Messages in chat that use this character will lose the speaker link if you proceed.`,
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      const imgs = await db.images.where({ characterId: character.id }).toArray();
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
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={remove}
      disabled={busy}
      className="mt-3 text-sm font-medium text-accent underline-offset-2 hover:underline disabled:opacity-50"
    >
      Delete
    </button>
  );
}
