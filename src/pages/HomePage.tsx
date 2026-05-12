import { useState } from "react";
import { Link } from "react-router-dom";
import {
  buildBackupPayload,
  downloadBackupJson,
  importBackupPayload,
  parseBackupFile,
} from "../lib/backup";

export function HomePage() {
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [exportOk, setExportOk] = useState(false);

  async function exportData() {
    setBackupError(null);
    setBackupBusy(true);
    try {
      const payload = await buildBackupPayload();
      downloadBackupJson(payload);
      setExportOk(true);
      window.setTimeout(() => setExportOk(false), 4500);
    } catch (e) {
      setBackupError(e instanceof Error ? e.message : "Export failed.");
    } finally {
      setBackupBusy(false);
    }
  }

  async function onImportFile(file: File | null) {
    if (!file) return;
    setBackupError(null);
    setBackupBusy(true);
    try {
      const raw = await parseBackupFile(file);
      if (
        !confirm(
          "Replace all data on this device with the backup? This cannot be undone.",
        )
      ) {
        return;
      }
      await importBackupPayload(raw);
    } catch (e) {
      setBackupError(e instanceof Error ? e.message : "Import failed.");
    } finally {
      setBackupBusy(false);
    }
  }

  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-ink md:text-5xl">
          Your characters. Your lines.
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-muted">
          CustomCaht is a local workspace for scripted character chats: upload art,
          curate a gallery, assemble conversations, and write every message yourself — no
          models, no servers.
        </p>
      </section>

      <ul className="grid gap-4 sm:grid-cols-3">
        <li>
          <Link
            to="/characters"
            className="lift-hover block h-full rounded-2xl border border-line bg-white/70 p-5 shadow-sm transition-colors hover:border-accent"
          >
            <span className="font-display text-lg font-semibold text-ink">Characters</span>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Design profiles, accents, and avatar images for each voice you own.
            </p>
          </Link>
        </li>
        <li>
          <Link
            to="/gallery"
            className="lift-hover block h-full rounded-2xl border border-line bg-white/70 p-5 shadow-sm transition-colors hover:border-accent"
          >
            <span className="font-display text-lg font-semibold text-ink">Gallery</span>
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
            <span className="font-display text-lg font-semibold text-ink">Chat</span>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Pick a thread and write the script line by line, character by character.
            </p>
          </Link>
        </li>
      </ul>

      <section
        className="rounded-2xl border border-line bg-white/60 p-6 shadow-sm"
        aria-labelledby="backup-heading"
      >
        <h2 id="backup-heading" className="font-display text-lg font-semibold text-ink">
          Backup
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Export everything (characters, images, threads, lines) as one JSON file. Import
          replaces the local database — keep exports in a safe place.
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
            <span>Import JSON</span>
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
        {exportOk ? (
          <p
            className="mt-3 rounded-lg border border-chat-you/25 bg-chat-you/10 px-3 py-2 text-sm font-medium text-chat-you"
            role="status"
            aria-live="polite"
          >
            Backup file downloaded — keep it somewhere safe.
          </p>
        ) : null}
        {backupError ? (
          <p className="mt-3 text-sm text-accent" role="alert">
            {backupError}
          </p>
        ) : null}
      </section>
    </div>
  );
}
