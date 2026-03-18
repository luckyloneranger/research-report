import * as Dialog from "@radix-ui/react-dialog";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({ open, title, message, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(isOpen) => { if (!isOpen) onCancel(); }}>
      <Dialog.Portal>
        <Dialog.Overlay
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.5)",
          }}
        />
        <Dialog.Content
          style={{
            position: "fixed",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            zIndex: 1001,
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 8,
            padding: 24,
            maxWidth: 400,
            width: "90%",
          }}
        >
          <Dialog.Title
            className="text-sm font-semibold mb-2"
            style={{ color: "var(--text-strong)" }}
          >
            {title}
          </Dialog.Title>
          <Dialog.Description
            className="text-sm mb-5"
            style={{ color: "var(--text-muted)", lineHeight: 1.5 }}
          >
            {message}
          </Dialog.Description>
          <div className="flex items-center justify-end gap-2">
            <Dialog.Close asChild>
              <button
                className="px-3 py-1.5 text-xs font-medium"
                style={{
                  background: "var(--border-subtle)",
                  color: "var(--text)",
                  border: "none",
                  borderRadius: 6,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
            </Dialog.Close>
            <button
              onClick={onConfirm}
              className="px-3 py-1.5 text-xs font-medium"
              style={{
                background: "var(--danger)",
                color: "#fff",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
              }}
            >
              Confirm
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
