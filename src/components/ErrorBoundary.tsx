import { Component, type ErrorInfo, type ReactNode } from 'react';
import { captureException } from '../lib/monitoring';
import { Button } from './ui/Button';

type Props = {
  children: ReactNode;
};

type State = {
  error: Error | null;
};

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught render error', error, info.componentStack);
    captureException(error, { componentStack: info.componentStack });
  }

  private recover = () => {
    this.setState({ error: null });
  };

  private reload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.error) {
      return this.props.children;
    }
    return (
      <div
        role="alert"
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          padding: 24,
          fontFamily: 'var(--font-sans, system-ui, sans-serif)',
          background: 'var(--bg, #0f1419)',
          color: 'var(--text, #e8eef4)',
        }}
      >
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Something went wrong</h1>
        <p style={{ margin: 0, maxWidth: 420, textAlign: 'center', color: 'var(--muted, #8b9aab)' }}>
          An unexpected error stopped this screen. You can try recovering, or reload the app.
        </p>
        <div style={{ display: 'flex', gap: 12 }}>
          <Button variant="secondary" onClick={this.recover}>
            Try again
          </Button>
          <Button variant="primary" onClick={this.reload}>
            Reload
          </Button>
        </div>
      </div>
    );
  }
}
