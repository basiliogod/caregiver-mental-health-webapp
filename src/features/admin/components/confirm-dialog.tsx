"use client";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Asset } from "@/components/layout/asset";
import { Button } from "@/components/ui/button";

/** Pop-up de confirmação para ações destrutivas e irreversíveis. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  busy = false,
  error,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next && !busy) onCancel();
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="confirm-backdrop" />
        <AlertDialog.Popup className="confirm-dialog">
          <Asset name="imgIconeAlertaErro" />
          <AlertDialog.Title className="confirm-title">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description className="quiet">
            {description}
          </AlertDialog.Description>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <div className="confirm-actions">
            <Button
              className="cta cta-outline"
              onClick={onCancel}
              disabled={busy}
            >
              Cancelar
            </Button>
            <Button
              className="cta cta-danger"
              onClick={onConfirm}
              disabled={busy}
            >
              {busy ? "A remover…" : confirmLabel}
            </Button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
