import { useEffect, useRef, useState } from "react";

/**
 * Creates an object URL from a Blob and revokes the previous one on change/unmount.
 * Prevents memory leaks by tracking URLs in a ref and cleaning up properly.
 */
export function useImageUrl(blob: Blob | undefined): string | undefined {
  const [url, setUrl] = useState<string | undefined>(undefined);
  const prevUrlRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!blob) {
      setUrl(undefined);
      if (prevUrlRef.current) {
        URL.revokeObjectURL(prevUrlRef.current);
        prevUrlRef.current = undefined;
      }
      return;
    }

    const newUrl = URL.createObjectURL(blob);
    prevUrlRef.current = newUrl;
    setUrl(newUrl);

    return () => {
      URL.revokeObjectURL(newUrl);
      if (prevUrlRef.current === newUrl) {
        prevUrlRef.current = undefined;
      }
    };
  }, [blob]);

  return url;
}
