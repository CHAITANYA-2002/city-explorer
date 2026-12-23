import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface Props {
  children: React.ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Without this, any render error in the map, planner or itinerary tree takes
 * the whole app down to a blank white page with no way back.
 */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Unhandled UI error:", error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ error: null });
    window.location.assign("/");
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="min-h-screen bg-heritage-sand flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-white rounded-[2.5rem] border border-primary/10 shadow-luxury p-10 text-center">
          <div className="w-16 h-16 rounded-[1.5rem] bg-primary/5 flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-8 h-8 text-primary" />
          </div>
          <h1 className="font-serif text-3xl italic text-foreground mb-3">
            The trail hit a snag
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed mb-8">
            Something went wrong while rendering this page. Your saved trip is
            still intact — head back to the start and pick up where you left off.
          </p>
          {import.meta.env.DEV && (
            <pre className="text-left text-[10px] text-destructive bg-destructive/5 rounded-2xl p-4 mb-8 overflow-auto max-h-40">
              {error.message}
            </pre>
          )}
          <button
            onClick={this.handleReset}
            className="w-full py-5 bg-foreground text-white rounded-[2rem] font-black text-[10px] tracking-[0.2em] uppercase shadow-luxury flex items-center justify-center gap-3 active:scale-95 transition-transform"
          >
            <RotateCcw className="w-4 h-4 text-accent" />
            Return to the Gateway
          </button>
        </div>
      </div>
    );
  }
}
