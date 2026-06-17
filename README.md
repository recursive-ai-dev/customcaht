# CustomChat

**Your characters. Your lines.**

CustomChat is a local-first workspace for scripted character conversations. Upload art, curate a gallery, assemble chat threads, and write every message yourself — no AI models, no servers, no cloud. Everything stays on your device and works offline after the first load.

## Features

- **Characters** — Create profiles with names, accent colors, optional descriptions, and avatar images. Each character becomes a distinct voice in your scripts.
- **Gallery** — Upload, caption, and tag images to characters. Browse the full archive or filter by character. Click any thumbnail for a full-size lightbox view. Drag-and-drop supported.
- **Chat** — Pick a thread, choose a speaker, and write each line yourself. Attach gallery images inline. Reorder lines with move-up/move-down controls. Edit or delete any message. Duplicate entire threads to branch your scripts.
- **Backup** — Export all your data (characters, images, threads, messages) as a single JSON file. Import to restore on any device. Your data never leaves your browser.
- **Offline** — Installable as a Progressive Web App. After the first visit, it runs without an internet connection.
- **Privacy** — Zero network calls. No telemetry, no accounts, no analytics. IndexedDB on your device is the only storage.

## Tech Stack

- React 19 + TypeScript
- Vite with PWA plugin (Workbox)
- Tailwind CSS v4
- Dexie (IndexedDB) for local persistence
- react-router-dom v7

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Project Structure

```
src/
  App.tsx               # Route definitions with error boundary & toast provider
  main.tsx              # Entry point, PWA registration
  index.css             # Tailwind + custom theme + animations
  components/
    Layout.tsx          # Header, nav, footer, mobile menu
    ErrorBoundary.tsx   # Crash recovery boundary
    Toasts.tsx          # Toast notification system
    ConfirmDialog.tsx   # Accessible confirm dialog (replaces native confirm)
    ImageLightbox.tsx   # Full-size image overlay
    LoadingSkeleton.tsx # Loading state components
  pages/
    HomePage.tsx        # Dashboard with stats, nav cards, backup
    CharactersPage.tsx  # Create, edit, delete characters
    GalleryPage.tsx     # Upload, browse, filter, lightbox
    ChatPage.tsx        # Threads, messages, reordering, duplication
  db/
    index.ts            # Dexie database schema
  hooks/
    useImageUrl.ts      # Object URL lifecycle management
    useConfirm.ts       # Declarative async confirm dialog
  lib/
    backup.ts           # Export/import JSON backup logic
    id.ts               # UUID generation
```

## Design Principles

- **Local-first**: All data in IndexedDB. No server dependency.
- **Accessible**: Skip links, focus-visible outlines, ARIA roles, keyboard navigation, `prefers-reduced-motion` support.
- **Polished**: Smooth page transitions, skeleton loading states, toast notifications, custom confirm dialogs, responsive layout with mobile hamburger menu.
- **Resilient**: Error boundaries, safe blob URL cleanup, transactional database writes.

## License

MIT
