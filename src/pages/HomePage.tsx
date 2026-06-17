import { useState } from "react";
import { Link } from "react-router-dom";
import {
  buildBackupPayload,
  downloadBackupJson,
  importBackupPayload,
  parseBackupFile,
} from "../lib/backup";
import { useConfirm } from "../hooks/useConfirm";
import { useToast } from "../components/Toasts";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";

export function HomePage() {
  const [backupBusy, setBackupBusy] = useState(false);
  const { toast } = useToast();
  const { confirm, confirmDialog } = useConfirm();

  const characterCount = useLiveQuery(() => db.characters.count(), []) ?? 0;
  const imageCount = useLiveQuery(() => db.images.count(), []) ?? 0;
  const conversationCount = useLiveQuery(() => db.conversations.count(), []) ?? 0;

  async function exportData() {
    setBackupBusy(true);
    try {
      const payload = await buildBackupPayload();
      downloadBackupJson(payload);
      toast("Backup file downloaded — keep it somewhere safe.", "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Export failed.", "error");
    } finally {
      setBackupBusy(false);
    }
  }

  async function onImportFile(file: File | null) {
    if (!file) return;
    setBackupBusy(true);
    try {
      const raw = await parseBackupFile(file);
      const ok = await confirm({
        title: "Import backup?",
        message:
          "Replace all data on this device with the backup? This cannot be undone.",
        confirmLabel: "Replace data",
        destructive: true,
      });
      if (!ok) return;
      await importBackupPayload(raw);
      toast("Backup imported successfully.", "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Import failed.", "error");
    } finally {
      setBackupBusy(false);
    }
  }

  return (
    <div className="space-y-10">
      {confirmDialog}

      <section className="space-y-3">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-ink md:text-5xl">
          Your characters. Your lines.
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-muted">
          CustomChat is a local workspace for scripted character chats: upload
          art, curate a gallery, assemble conversations, and write every message
          yourself — no models, no servers.
        </p>
      </section>

      {/* Stats summary */}
      <div className="flex flex-wrap gap-4">
        <Link
          to="/characters"
          className="lift-hover flex items-center gap-3 rounded-2xl border border-line bg-white/70 px-5 py-4 shadow-sm transition-colors hover:border-accent"
        >
          <span className="text-2xl">👤</span>
          <div>
            <span className="font-display text-2xl font-semibold text-ink">
              {characterCount}
            </span>
            <p className="text-xs text-muted">
              Character{characterCount !== 1 ? "s" : ""}
            </p>
          </div>
        </Link>
        <Link
          to="/gallery"
          className="lift-hover flex items-center gap-3 rounded-2xl border border-line bg-white/70 px-5 py-4 shadow-sm transition-colors hover:border-accent"
        >
          <span className="text-2xl">🖼</span>
          <div>
            <span className="font-display text-2xl font-semibold text-ink">
              {imageCount}
            </span>
            <p className="text-xs text-muted">
              Image{imageCount !== 1 ? "s" : ""}
            </p>
          </div>
        </Link>
        <Link
          to="/chat"
          className="lift-hover flex items-center gap-3 rounded-2xl border border-line bg-white/70 px-5 py-4 shadow-sm transition-colors hover:border-accent"
        >
          <span className="text-2xl">💬</span>
          <div>
            <span className="font-display text-2xl font-semibold text-ink">
              {conversationCount}
            </span>
            <p className="text-xs text-muted">
              Thread{conversationCount !== 1 ? "s" : ""}
            </p>
          </div>
        </Link>
      </div>

      <ul className="grid gap-4 sm:grid-cols-3">
        <li>
          <Link
            to="/characters"
            className="lift-hover block h-full rounded-2xl border border-line bg-white/70 p-5 shadow-sm transition-colors hover:border-accent"
          >
            <span className="font-display text-lg font-semibold text-ink">
              Characters
            </span>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Design profiles, accents, and avatar images for each voice you
              own.
            </p>
          </Link>
        </li>
        <li>
          <Link
            to="/gallery"
            className="lift-hover block h-full rounded-2xl border border-line bg-white/70 p-5 shadow-sm transition-colors hover:border-accent"
          >
            <span className="font-display text-lg font-semibold text-ink">
              Gallery
            </span>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Browse and tag artwork stored entirely in your browser.
            </p>
          </Link>
        </li>
        <li>
          <Link
            to="/chat"
            className="lift-hover block h-full rounded-2xl border border-line bg-white/70 p-5 shadow-sm transition-colors hover:border-accent"
          >
            <span className="font-display text-lg font-semibold text-ink">
              Chat
            </span>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Pick a thread and write the script line by line, character by
              character.
            </p>
          </Link>
        </li>
      </ul>

      <section
        className="rounded-2xl border border-line bg-white/60 p-6 shadow-sm"
        aria-labelledby="backup-heading"
      >
        <h2
          id="backup-heading"
          className="font-display text-lg font-semibold text-ink"
        >
          Backup
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Export everything (characters, images, threads, lines) as one JSON
          file. Import replaces the local database — keep exports in a safe
          place.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={exportData}
            disabled={backupBusy}
            className="rounded-xl bg-chat-you px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-50"
          >
            {backupBusy ? "Working…" : "Export JSON"}
          </button>
          <label className="inline-flex cursor-pointer items-center rounded-xl border border-line bg-paper px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-paper-dim">
            <span>{backupBusy ? "Working…" : "Import JSON"}</span>
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              disabled={backupBusy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                void onImportFile(f ?? null);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      </section>
    </div>
  );
}
