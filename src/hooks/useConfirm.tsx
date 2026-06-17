import { useCallback, useState, type ReactNode } from "react";
import { ConfirmDialog } from "../components/ConfirmDialog";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface ConfirmOptions {
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

interface ConfirmState extends ConfirmOptions {
  open: boolean;
  resolver: ((value: boolean) => void) | null;
}

const INITIAL_STATE: ConfirmState = {
  open: false,
  title: "",
  message: "",
  confirmLabel: undefined,
  cancelLabel: undefined,
  destructive: false,
  resolver: null,
};

/**
 * Hook that provides a `confirm` async function and a ConfirmDialog element.
 *
 * Usage:
 *   const { confirm, confirmDialog } = useConfirm();
 *   const ok = await confirm({ title: "Delete?", message: "Cannot undo." });
 *   if (ok) { ... }
 *   // render {confirmDialog} somewhere in your component tree
 */
export function useConfirm() {
  const [state, setState] = useState<ConfirmState>(INITIAL_STATE);

  const confirm = useCallback(
    (options: ConfirmOptions): Promise<boolean> => {
      return new Promise<boolean>((resolve) => {
        setState({ ...options, open: true, resolver: resolve });
      });
    },
    [],
  );

  const handleConfirm = useCallback(() => {
    state.resolver?.(true);
    setState(INITIAL_STATE);
  }, [state.resolver]);

  const handleCancel = useCallback(() => {
    state.resolver?.(false);
    setState(INITIAL_STATE);
  }, [state.resolver]);

  const confirmDialog = state.open ? (
    <ConfirmDialog
      open={state.open}
      title={state.title}
      message={state.message}
      confirmLabel={state.confirmLabel}
      cancelLabel={state.cancelLabel}
      destructive={state.destructive}
      onConfirm={handleConfirm}
      onCancel={handleCancel}
    />
  ) : null;

  return { confirm, confirmDialog };
}
