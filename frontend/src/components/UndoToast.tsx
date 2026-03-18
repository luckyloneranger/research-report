import toast from "react-hot-toast";

interface UndoToastOptions {
  message: string;
  onUndo: () => void;
  duration?: number;
}

export function showUndoToast({ message, onUndo, duration = 5000 }: UndoToastOptions) {
  toast(
    (t) => (
      <div className="flex items-center gap-3">
        <span className="text-sm">{message}</span>
        <button
          onClick={() => {
            onUndo();
            toast.dismiss(t.id);
          }}
          className="text-xs font-medium px-2 py-1 shrink-0"
          style={{
            background: "var(--primary-muted)",
            color: "var(--primary)",
            borderRadius: 4,
            border: "none",
            cursor: "pointer",
          }}
        >
          Undo
        </button>
      </div>
    ),
    { duration }
  );
}
