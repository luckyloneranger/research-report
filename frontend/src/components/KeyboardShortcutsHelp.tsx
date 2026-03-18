import * as Dialog from "@radix-ui/react-dialog";

interface KeyboardShortcutsHelpProps {
  open: boolean;
  onClose: () => void;
}

const shortcuts = [
  { keys: "?", description: "Show this help" },
  { keys: "N", description: "Focus topic input (Research page)" },
  { keys: "/", description: "Focus search input" },
  { keys: "Escape", description: "Close panel/modal" },
];

const badgeStyle: React.CSSProperties = {
  background: "var(--surface-raised)",
  borderRadius: 4,
  color: "var(--text-muted)",
  padding: "2px 6px",
  fontSize: 11,
  fontFamily: "monospace",
  fontWeight: 500,
  display: "inline-block",
  minWidth: 20,
  textAlign: "center",
};

export default function KeyboardShortcutsHelp({ open, onClose }: KeyboardShortcutsHelpProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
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
            maxWidth: 360,
            width: "90%",
          }}
        >
          <Dialog.Title
            className="text-sm font-semibold mb-4"
            style={{ color: "var(--text-strong)" }}
          >
            Keyboard shortcuts
          </Dialog.Title>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {shortcuts.map((s) => (
              <div
                key={s.keys}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <span className="text-sm" style={{ color: "var(--text)" }}>
                  {s.description}
                </span>
                <span style={badgeStyle}>{s.keys}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-end mt-5">
            <Dialog.Close asChild>
              <button
                aria-label="Close keyboard shortcuts"
                className="px-3 py-1.5 text-xs font-medium"
                style={{
                  background: "var(--border-subtle)",
                  color: "var(--text)",
                  border: "none",
                  borderRadius: 6,
                  cursor: "pointer",
                }}
              >
                Close
              </button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
