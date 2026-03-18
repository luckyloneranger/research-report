import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="flex items-center justify-center min-h-screen"
          style={{ background: "var(--bg)" }}
        >
          <div className="text-center">
            <h1
              className="text-lg font-semibold mb-2"
              style={{ color: "var(--text-strong)" }}
            >
              Something went wrong
            </h1>
            <p className="text-sm mb-4" style={{ color: "var(--text-muted)" }}>
              An unexpected error occurred.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium"
              style={{
                background: "var(--primary)",
                color: "#0d1117",
                borderRadius: 6,
                border: "none",
                cursor: "pointer",
              }}
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
