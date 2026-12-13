import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface ModuleBoundaryProps {
  moduleKey: string;
  onResetToHome: () => void;
  children: ReactNode;
}

interface ModuleBoundaryState {
  hasError: boolean;
}

/**
 * Isolates each lazy page module so an unexpected error in one screen
 * never crashes the shell or affects other modules.
 */
export default class ModuleBoundary extends Component<
  ModuleBoundaryProps,
  ModuleBoundaryState
> {
  state: ModuleBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ModuleBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`Module "${this.props.moduleKey}" error:`, error, info.componentStack);
  }

  componentDidUpdate(prevProps: ModuleBoundaryProps) {
    if (prevProps.moduleKey !== this.props.moduleKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-20 flex flex-col items-center justify-center px-6 text-center gap-4 bg-transparent text-[var(--txt)]">
          <div className="card-3d max-w-[340px] w-full rounded-[24px] p-6 space-y-4">
            <h2 className="font-display text-[1.15rem] font-bold text-[var(--txt)]">
              Screen temporarily unavailable
            </h2>
            <p className="text-[0.86rem] text-[var(--mut)] leading-relaxed">
              This screen hit an unexpected issue. Your saved data is safe.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                this.props.onResetToHome();
              }}
              className="btn-3d-emerald w-full min-h-[46px] rounded-xl text-white font-display font-semibold text-[0.9rem] cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
