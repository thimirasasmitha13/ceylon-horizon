import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let readableMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed.error) {
          readableMessage = `${parsed.error}${parsed.path ? ` (${parsed.operationType ?? 'read'} on ${parsed.path})` : ''}`;
        }
      } catch {
        // Not a serialized FirestoreErrorInfo JSON payload
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-[#040B1A] px-6 text-slate-100">
          <div className="glass-panel max-w-lg rounded-3xl p-8 text-center">
            <p className="text-xs font-medium text-blue-300">Ceylon Horizon</p>
            <h1 className="mt-2 font-display text-3xl font-medium text-white">
              Session Interrupted
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              {readableMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-blue-500 cursor-pointer"
            >
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
