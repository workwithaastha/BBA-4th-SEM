import { Component } from 'react'
import type { ReactNode } from 'react'

/** Catches render crashes so the page never goes blank; offers a reload (fixes stale cached versions). */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="crash">
        <h1>Oops, something slipped 🙈</h1>
        <p>The site was probably updated while this tab was open.</p>
        <button className="primary" onClick={() => window.location.reload()}>
          Reload ✨
        </button>
      </main>
    )
  }
}
