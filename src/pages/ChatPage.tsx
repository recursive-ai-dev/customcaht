import { useLiveQuery } from "dexie-react-hooks";
import {
  FormEvent,
  KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  db,
  type Character,
  type Conversation,
  type ImageRecord,
  type Message,
} from "../db";
import { newId } from "../lib/id";
import { useImageUrl } from "../hooks/useImageUrl";
import { useConfirm } from "../hooks/useConfirm";
import { useToast } from "../components/Toasts";
import { ImageLightbox } from "../components/ImageLightbox";
import { LoadingIndicator, SkeletonMessage } from "../components/LoadingSkeleton";

function modifierShortcutLabel(): string {
  if (typeof navigator === "undefined") return "Ctrl";
  return /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent) ? "⌘" : "Ctrl";
}

async function renumberSortOrders(conversationId: string): Promise<void> {
  const msgs = await db.messages
    .where({ conversationId })
    .sortBy("sortOrder");
  await db.transaction("rw", db.messages, async () => {
    for (let i = 0; i < msgs.length; i++) {
      if (msgs[i]!.sortOrder !== i) {
        await db.messages.update(msgs[i]!.id, { sortOrder: i });
      }
    }
  });
}

export function ChatPage() {
  const conversations = useLiveQuery(
    () => db.conversations.orderBy("updatedAt").reverse().toArray(),
    [],
  );
  const characters = useLiveQuery(
    () => db.characters.orderBy("name").toArray(),
    [],
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();

  const convList = conversations ?? [];

  useEffect(() => {
    if (activeId) return;
    if (convList[0]) setActiveId(convList[0].id);
  }, [activeId, convList]);

  useEffect(() => {
    if (!activeId) return;
    if (!convList.some((c) => c.id === activeId)) {
      setActiveId(convList[0]?.id ?? null);
    }
  }, [convList, activeId]);

  async function createConversation() {
    const now = Date.now();
    const id = newId();
    await db.conversations.add({
      id,
      title: `Thread ${new Date().toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })}`,
      createdAt: now,
      updatedAt: now,
    });
    setActiveId(id);
    toast("New thread created.", "success");
  }

  async function deleteConversation(
    conversationId: string,
    title: string,
  ) {
    await db.transaction("rw", db.messages, db.conversations, async () => {
      await db.messages.where({ conversationId }).delete();
      await db.conversations.delete(conversationId);
    });
    setActiveId((prev) => (prev === conversationId ? null : prev));
    toast(`"${title}" deleted.`, "info");
  }

  async function duplicateConversation(conv: Conversation) {
    const now = Date.now();
    const newConvId = newId();
    const msgs = await db.messages
      .where({ conversationId: conv.id })
      .sortBy("sortOrder");

    await db.transaction("rw", db.conversations, db.messages, async () => {
      await db.conversations.add({
        id: newConvId,
        title: `${conv.title} (copy)`,
        createdAt: now,
        updatedAt: now,
      });
      for (const m of msgs) {
        await db.messages.add({
          id: newId(),
          conversationId: newConvId,
          characterId: m.characterId,
          body: m.body,
          imageId: m.imageId,
          sortOrder: m.sortOrder,
          createdAt: now + m.sortOrder,
        });
      }
    });
    setActiveId(newConvId);
    toast("Thread duplicated.", "success");
  }

  const filteredConvList = useMemo(() => {
    if (!searchQuery.trim()) return convList;
    const q = searchQuery.toLowerCase();
    return convList.filter((c) => c.title.toLowerCase().includes(q));
  }, [convList, searchQuery]);

  const active =
    convList.find((c) => c.id === activeId) ?? (convList[0] ?? null);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-semibold text-ink">Chat</h1>
        <p className="text-muted">
          Choose a thread and write each line yourself — pick who speaks and
          optionally attach an image from your gallery.
        </p>
      </header>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="lg:w-60 lg:shrink-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-muted">
              Threads
            </h2>
            <button
              type="button"
              onClick={createConversation}
              className="rounded-lg bg-chat-you px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-90"
            >
              New
            </button>
          </div>
          {convList.length > 3 && (
            <label className="mt-2 block">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-line bg-paper px-3 py-1.5 text-xs text-ink"
                placeholder="Search threads…"
              />
            </label>
          )}
          <ul className="mt-3 space-y-1 mobile-nav-scroll max-h-[40vh] overflow-y-auto lg:max-h-none">
            {filteredConvList.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setActiveId(c.id)}
                  className={[
                    "w-full rounded-lg px-3 py-2 text-left text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                    c.id === active?.id
                      ? "bg-accent text-white"
                      : "text-ink hover:bg-paper-dim",
                  ].join(" ")}
                >
                  <span className="line-clamp-2">{c.title}</span>
                </button>
              </li>
            ))}
          </ul>
          {convList.length === 0 ? (
            <p className="mt-2 text-sm text-muted">No threads — create one.</p>
          ) : null}
        </aside>

        <div className="min-w-0 flex-1">
          {!active ? (
            <EmptyThreads onCreate={createConversation} />
          ) : (
            <ChatThread
              conversation={active}
              characters={characters ?? []}
              onRename={async (title: string) => {
                const now = Date.now();
                await db.conversations.update(active.id, {
                  title,
                  updatedAt: now,
                });
                toast("Thread renamed.", "success");
              }}
              onDeleteConversation={() =>
                deleteConversation(active.id, active.title)
              }
              onDuplicate={() => duplicateConversation(active)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyThreads({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white/50 p-10 text-center">
      <p className="text-muted">Start a conversation thread to write your script.</p>
      <button
        type="button"
        onClick={onCreate}
        className="mt-4 rounded-xl bg-chat-you px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-90"
      >
        Create thread
      </button>
    </div>
  );
}

function ChatThread({
  conversation,
  characters,
  onRename,
  onDeleteConversation,
  onDuplicate,
}: {
  conversation: Conversation;
  characters: Character[];
  onRename: (title: string) => Promise<void>;
  onDeleteConversation: () => void | Promise<void>;
  onDuplicate: () => void | Promise<void>;
}) {
  const messages = useLiveQuery(
    () =>
      db.messages
        .where({ conversationId: conversation.id })
        .sortBy("sortOrder"),
    [conversation.id],
  );
  const galleryImages = useLiveQuery(
    () => db.images.orderBy("createdAt").reverse().toArray(),
    [],
  );

  const [draft, setDraft] = useState("");
  const [characterId, setCharacterId] = useState<string>("");
  const [imageId, setImageId] = useState<string>("");
  const [renaming, setRenaming] = useState(false);
  const [titleDraft, setTitleDraft] = useState(conversation.title);
  const bottomRef = useRef<HTMLDivElement>(null);
  const { confirm, confirmDialog } = useConfirm();

  useEffect(() => {
    setTitleDraft(conversation.title);
  }, [conversation.title]);

  useEffect(() => {
    if (characters[0] && !characterId) {
      setCharacterId(characters[0].id);
    }
  }, [characters, characterId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages?.length]);

  const modKey = useMemo(() => modifierShortcutLabel(), []);
  const charMap = useMemo(
    () => new Map(characters.map((c) => [c.id, c])),
    [characters],
  );

  async function addLine() {
    const body = draft.trim();
    if (!body || !characterId) return;

    const list = messages ?? [];
    const sortOrder = list.length
      ? Math.max(...list.map((m) => m.sortOrder)) + 1
      : 0;
    const now = Date.now();
    const msgId = newId();

    await db.transaction("rw", db.messages, db.conversations, async () => {
      await db.messages.add({
        id: msgId,
        conversationId: conversation.id,
        characterId,
        body,
        imageId: imageId || undefined,
        sortOrder,
        createdAt: now,
      });
      await db.conversations.update(conversation.id, { updatedAt: now });
    });

    setDraft("");
    setImageId("");
  }

  function onComposerKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      void addLine();
    }
  }

  async function saveTitle(e: FormEvent) {
    e.preventDefault();
    const t = titleDraft.trim();
    if (t) await onRename(t);
    setRenaming(false);
  }

  async function handleDeleteThread() {
    const ok = await confirm({
      title: "Delete thread?",
      message: `"${conversation.title}" and every line in this thread will be permanently deleted.`,
      confirmLabel: "Delete thread",
      destructive: true,
    });
    if (ok) onDeleteConversation();
  }

  if (characters.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-white/70 p-6 text-muted">
        Add at least one character before writing chat lines.{" "}
        <a href="/characters" className="text-accent underline">
          Create one →
        </a>
      </div>
    );
  }

  const msgList = messages ?? [];

  return (
    <div className="flex flex-col rounded-2xl border border-line bg-white/80 shadow-sm">
      {confirmDialog}
      <div className="border-line border-b px-4 py-3">
        {renaming ? (
          <form onSubmit={saveTitle} className="flex gap-2">
            <input
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-line bg-paper px-3 py-1.5 text-sm"
              autoFocus
            />
            <button
              type="submit"
              className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setRenaming(false)}
              className="rounded-lg px-3 py-1.5 text-xs text-muted hover:bg-paper-dim"
            >
              Cancel
            </button>
          </form>
        ) : (
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="font-display text-lg font-semibold leading-snug text-ink">
              {conversation.title}
            </h2>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setRenaming(true)}
                className="text-xs font-medium text-accent underline-offset-2 hover:underline"
              >
                Rename
              </button>
              <button
                type="button"
                onClick={() => void onDuplicate()}
                className="text-xs font-medium text-muted underline-offset-2 hover:underline"
              >
                Duplicate
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteThread()}
                className="text-xs font-medium text-accent underline-offset-2 hover:underline"
              >
                Delete thread
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="chat-scroll max-h-[min(70vh,560px)] space-y-3 overflow-y-auto px-4 py-4">
        {messages === undefined ? (
          <div className="space-y-3">
            <LoadingIndicator label="Loading messages…" />
            <SkeletonMessage />
            <div className="flex justify-end">
              <SkeletonMessage />
            </div>
          </div>
        ) : msgList.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">
            No messages yet — write the opening line below.
          </p>
        ) : (
          msgList.map((m, idx) => {
            const ch = charMap.get(m.characterId);
            const alignEnd = idx % 2 === 1;
            return (
              <div
                key={m.id}
                className={alignEnd ? "flex justify-end" : "flex justify-start"}
              >
                <MessageBubble
                  message={m}
                  character={ch}
                  characters={characters}
                  galleryImages={galleryImages ?? []}
                  charMap={charMap}
                  conversationId={conversation.id}
                  alignEnd={alignEnd}
                />
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void addLine();
        }}
        className="border-line border-t bg-paper/80 px-4 py-4"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs font-medium text-muted">Speaker</span>
            <select
              value={characterId}
              onChange={(e) => setCharacterId(e.target.value)}
              className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink"
              required
            >
              {characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs font-medium text-muted">
              Attach image (optional)
            </span>
            <select
              value={imageId}
              onChange={(e) => setImageId(e.target.value)}
              className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink"
            >
              <option value="">None</option>
              {(galleryImages ?? []).map((img) => (
                <option key={img.id} value={img.id}>
                  {img.caption || img.id.slice(0, 8)}
                  {img.characterId
                    ? ` — ${charMap.get(img.characterId)?.name ?? "character"}`
                    : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs font-medium text-muted">Line</span>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onComposerKeyDown}
              rows={3}
              className="w-full resize-y rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink outline-none ring-accent/30 focus:ring-2"
              placeholder="Write what this character says…"
              required
              aria-describedby="composer-hint"
            />
            <div className="flex items-center justify-between">
              <p id="composer-hint" className="text-xs text-muted">
                <kbd className="rounded border border-line/80 bg-paper-dim px-1.5 py-0.5 font-sans text-[11px] shadow-sm">
                  {modKey}
                </kbd>{" "}
                +{" "}
                <kbd className="rounded border border-line/80 bg-paper-dim px-1.5 py-0.5 font-sans text-[11px] shadow-sm">
                  Enter
                </kbd>{" "}
                to add line
              </p>
              <span className="text-xs text-muted">
                {draft.length > 0 && `${draft.length} chars`}
              </span>
            </div>
          </label>
        </div>
        <button
          type="submit"
          className="mt-3 rounded-xl bg-chat-you px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-90"
        >
          Add line
        </button>
      </form>
    </div>
  );
}

function MessageBubble({
  message,
  character,
  characters,
  galleryImages,
  charMap,
  conversationId,
  alignEnd,
}: {
  message: Message;
  character: Character | undefined;
  characters: Character[];
  galleryImages: ImageRecord[];
  charMap: Map<string, Character>;
  conversationId: string;
  alignEnd: boolean;
}) {
  const img = useLiveQuery(
    async (): Promise<ImageRecord | undefined> => {
      if (!message.imageId) return undefined;
      return db.images.get(message.imageId);
    },
    [message.imageId],
  );
  const imgUrl = useImageUrl(img?.blob);
  const avatar = useLiveQuery(
    async () => {
      if (!character?.avatarImageId) return undefined;
      return db.images.get(character.avatarImageId);
    },
    [character?.avatarImageId],
  );
  const avatarBlobUrl = useImageUrl(avatar?.blob);
  const accent = character?.accentHex ?? "#5c5348";

  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(message.body);
  const [cid, setCid] = useState(message.characterId);
  const [iid, setIid] = useState(message.imageId ?? "");
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const { toast } = useToast();
  const { confirm, confirmDialog } = useConfirm();

  useEffect(() => {
    setBody(message.body);
    setCid(message.characterId);
    setIid(message.imageId ?? "");
  }, [message.id, message.body, message.characterId, message.imageId]);

  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    const t = body.trim();
    if (!t || !cid) return;
    const now = Date.now();
    await db.transaction("rw", db.messages, db.conversations, async () => {
      await db.messages.update(message.id, {
        body: t,
        characterId: cid,
        imageId: iid || undefined,
      });
      await db.conversations.update(conversationId, { updatedAt: now });
    });
    setEditing(false);
    toast("Line updated.", "success");
  }

  async function removeMessage() {
    const ok = await confirm({
      title: "Remove line?",
      message: "This line will be permanently removed from the script.",
      confirmLabel: "Remove",
      destructive: true,
    });
    if (!ok) return;
    await db.messages.delete(message.id);
    await renumberSortOrders(conversationId);
    const now = Date.now();
    await db.conversations.update(conversationId, { updatedAt: now });
    toast("Line removed.", "info");
  }

  async function moveMessage(direction: -1 | 1) {
    const msgs = await db.messages
      .where({ conversationId })
      .sortBy("sortOrder");
    const currentIdx = msgs.findIndex((m) => m.id === message.id);
    if (currentIdx < 0) return;
    const targetIdx = currentIdx + direction;
    if (targetIdx < 0 || targetIdx >= msgs.length) return;

    // Swap sort orders
    const now = Date.now();
    await db.transaction("rw", db.messages, db.conversations, async () => {
      await db.messages.update(message.id, {
        sortOrder: msgs[targetIdx]!.sortOrder,
      });
      await db.messages.update(msgs[targetIdx]!.id, {
        sortOrder: message.sortOrder,
      });
      await db.conversations.update(conversationId, { updatedAt: now });
    });
  }

  return (
    <>
      {confirmDialog}
      {lightboxOpen && imgUrl ? (
        <ImageLightbox
          src={imgUrl}
          alt="Attached image"
          onClose={() => setLightboxOpen(false)}
        />
      ) : null}
      <article
        className={[
          "max-w-[min(92%,28rem)] rounded-2xl border px-4 py-3 shadow-sm transition-[box-shadow,transform] duration-200 sm:max-w-[min(78%,24rem)]",
          alignEnd ? "rounded-br-md" : "rounded-bl-md",
        ].join(" ")}
        style={{
          backgroundColor: `${accent}14`,
          borderColor: `${accent}44`,
        }}
      >
        <header className="mb-2 flex flex-wrap items-center gap-2">
          {/* Avatar */}
          <div
            className="h-6 w-6 shrink-0 overflow-hidden rounded-full border"
            style={{ borderColor: `${accent}66` }}
          >
            {avatarBlobUrl ? (
              <img
                src={avatarBlobUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center text-[9px] font-bold"
                style={{ backgroundColor: `${accent}22`, color: accent }}
              >
                {(character?.name ?? "?").slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>
          <span
            className="font-display text-sm font-semibold"
            style={{ color: accent }}
          >
            {character?.name ?? "Unknown"}
          </span>
          <div className="ml-auto flex items-center gap-2">
            {!editing && (
              <>
                <button
                  type="button"
                  onClick={() => void moveMessage(-1)}
                  className="text-[11px] text-muted hover:text-ink"
                  aria-label="Move up"
                  title="Move up"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => void moveMessage(1)}
                  className="text-[11px] text-muted hover:text-ink"
                  aria-label="Move down"
                  title="Move down"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="text-[11px] font-medium text-accent underline-offset-2 hover:underline"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void removeMessage()}
                  className="text-[11px] font-medium text-muted underline-offset-2 hover:underline"
                >
                  Delete
                </button>
              </>
            )}
            <time
              className="text-[11px] text-muted"
              dateTime={new Date(message.createdAt).toISOString()}
            >
              {new Date(message.createdAt).toLocaleTimeString(undefined, {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </time>
          </div>
        </header>

        {editing ? (
          <form onSubmit={saveEdit} className="space-y-3 border-t pt-3" style={{ borderColor: `${accent}33` }}>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-muted">Speaker</span>
              <select
                value={cid}
                onChange={(e) => setCid(e.target.value)}
                className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm"
                required
              >
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-muted">Image</span>
              <select
                value={iid}
                onChange={(e) => setIid(e.target.value)}
                className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm"
              >
                <option value="">None</option>
                {galleryImages.map((gimg) => (
                  <option key={gimg.id} value={gimg.id}>
                    {gimg.caption || gimg.id.slice(0, 8)}
                    {gimg.characterId
                      ? ` — ${charMap.get(gimg.characterId)?.name ?? "character"}`
                      : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-muted">Line</span>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={3}
                className="w-full resize-y rounded-lg border border-line bg-paper px-3 py-2 text-sm"
                required
              />
            </label>
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-lg bg-chat-you px-3 py-1.5 text-xs font-semibold text-white"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-lg px-3 py-1.5 text-xs text-muted hover:bg-paper-dim"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            {imgUrl ? (
              <div
                className="mb-2 cursor-zoom-in overflow-hidden rounded-lg border border-line"
                onClick={() => setLightboxOpen(true)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setLightboxOpen(true);
                  }
                }}
              >
                <img
                  src={imgUrl}
                  alt="Attached"
                  className="max-h-48 w-full object-cover"
                  loading="lazy"
                />
              </div>
            ) : null}
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
              {message.body}
            </p>
          </>
        )}
      </article>
    </>
  );
}
