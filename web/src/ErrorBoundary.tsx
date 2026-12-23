import { Component } from 'react'
import type { ReactNode } from 'react'

/** Catches render crashes so the page never goes blank; offers a reload (fixes stale cached versions). */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean; msg: string }> {
  state = { failed: false, msg: '' }
  static getDerivedStateFromError(e: unknown) {
    return { failed: true, msg: String((e as Error)?.stack ?? e).slice(0, 500) }
  }
  retried = false
  componentDidCatch(e: unknown, info: { componentStack?: string | null }) {
    console.error('CRASH', e, info.componentStack)
    // DOM-race errors (removeChild) are transient: remount once before showing the crash screen.
    if (!this.retried && /removeChild|insertBefore/.test(String(e))) {
      this.retried = true
      setTimeout(() => this.setState({ failed: false, msg: '' }), 50)
    }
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
        <small className="crash-msg">{this.state.msg}</small>
      </main>
    )
  }
}
