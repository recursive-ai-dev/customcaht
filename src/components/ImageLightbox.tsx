import { useCallback, useEffect } from "react";

interface ImageLightboxProps {
  src: string;
  alt: string;
  caption?: string;
  onClose: () => void;
}

export function ImageLightbox({
  src,
  alt,
  caption,
  onClose,
}: ImageLightboxProps) {
  const onKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " ") {
        e.preventDefault();
        onClose();
      }
    },
    [onClose],
  );

  useEffect(() => {
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onKey]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Image preview"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-ink/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      {/* Image */}
      <figure className="relative z-10 flex max-h-[90dvh] max-w-[90vw] flex-col items-center">
        <img
          src={src}
          alt={alt}
          className="max-h-[80dvh] max-w-full rounded-2xl object-contain shadow-2xl"
        />
        {caption ? (
          <figcaption className="mt-3 rounded-xl bg-paper/90 px-4 py-2 text-center text-sm text-muted shadow-md">
            {caption}
          </figcaption>
        ) : null}
        <button
          type="button"
          onClick={onClose}
          className="absolute -right-2 -top-2 flex h-9 w-9 items-center justify-center rounded-full bg-paper text-ink shadow-lg transition hover:bg-paper-dim"
          aria-label="Close preview"
        >
          ✕
        </button>
      </figure>
    </div>
  );
}
