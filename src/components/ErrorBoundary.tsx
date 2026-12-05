import React, { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Workspace ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let parsedMsg = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && parsed.error) {
          parsedMsg = `${parsed.error} (${parsed.operationType} on ${parsed.path || 'workspace'})`;
        }
      } catch {
        // Keep raw message
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FBFBFA] dark:bg-[#141413] p-6">
          <div className="max-w-md w-full border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1B1B19] rounded-xl p-6 space-y-4">
            <h1 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              Workspace Sync Interrupted
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 break-words">
              {parsedMsg}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              Recover Workspace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
