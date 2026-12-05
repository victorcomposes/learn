import { Component, type ReactNode } from 'react';

/** Catches a lazy chunk that fails to load, for example after a new deploy, and offers a reload. */
export class LoadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="page narrow">
        <h1 tabIndex={-1} className="page-title">This page did not load</h1>
        <p className="lede">The site may have been updated since you opened it. Reload to get the new version. Your progress is kept.</p>
        <div className="row-actions"><button type="button" className="btn primary" onClick={() => location.reload()}>Reload</button></div>
      </div>
    );
  }
}
