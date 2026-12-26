import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  failed: boolean;
}

/** A failed lazy module must not leave visitors with an empty page. */
export class AppErrorBoundary extends React.Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Shadikabbo page failed to load', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
        <section role="alert" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <p className="text-sm font-bold text-[#D91B2B]">Shadikabbo.com</p>
          <h1 className="mt-3 text-xl font-bold text-slate-900">This page could not load</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            A page component could not be loaded. Check your connection, then reload to try again.
          </p>
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Your saved account and profile data are unchanged. Reloading may discard unsaved form entries.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 min-h-11 rounded-xl bg-[#1f2687] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0f1744]"
          >
            Reload Site
          </button>
        </section>
      </main>
    );
  }
}