import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

const ResetIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h5M20 20v-5h-5" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 12a8 8 0 018-8h.5" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12a8 8 0 01-8 8h-.5" />
    </svg>
);

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  // FIX: Initializing state in the constructor instead of using a class field.
  // The class field syntax was causing TypeScript to fail to resolve inherited properties
  // like `props` and `setState` from `React.Component`. Using a constructor with `super(props)`
  // is the standard way to initialize state and ensures the component's `this` context
  // and inherited members are correctly established.
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }
  
  handleResetAttempt = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full glass-card rounded-xl flex flex-col items-center justify-center p-6 text-center border border-red-500/30">
          <div className="text-red-400 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Something went wrong</h3>
          <p className="text-slate-400 mb-6">An error occurred in this section of the application.</p>
          <button
            onClick={this.handleResetAttempt}
            className="flex items-center justify-center gap-2 bg-red-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-red-500 disabled:bg-slate-700 transition-all transform hover:scale-105"
          >
            <ResetIcon />
            Try Again
          </button>
          {this.state.error && (
            <details className="mt-4 text-left w-full max-w-md bg-slate-900/50 p-2 rounded-lg">
              <summary className="cursor-pointer text-slate-500 text-sm">Error Details</summary>
              <pre className="mt-2 text-xs text-red-300 overflow-auto font-mono">
                <code>
                    {this.state.error.stack}
                </code>
              </pre>
            </details>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
