import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  onReset: () => void;
}
interface State {
  hasError: boolean;
  message: string | null;
}

/**
 * Recoverable error boundary for the investor demo. Per the required state-machine
 * rule "errors must show a recoverable UI state, not a dead screen" — a render
 * error inside any demo screen no longer blanks the whole page; it shows a
 * message and a reset control instead.
 */
export class DemoErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: null };

  static getDerivedStateFromError(error: unknown): State {
    return { hasError: true, message: error instanceof Error ? error.message : String(error) };
  }

  componentDidCatch(error: unknown) {
    // eslint-disable-next-line no-console
    console.error("[DemoErrorBoundary] caught render error:", error);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: null });
    this.props.onReset();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="brain-error-screen" role="alert">
          <div className="config-label">SCREEN ERROR — RECOVERABLE</div>
          <p>{this.state.message ?? "An unexpected error occurred while rendering this screen."}</p>
          <button className="brain-primary" onClick={this.handleReset}>
            Reset demo
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
