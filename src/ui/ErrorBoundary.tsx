import { Component, type ReactNode } from 'react'
import { reportError } from '../errorReports'
import { t } from '../i18n'

interface Props {
  children: ReactNode
}

interface State {
  failed: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: unknown): void {
    reportError(error, 'react')
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children
    return (
      <div className="error-boundary" role="alert">
        <p>{t('errorBoundary.message')}</p>
        <button className="button button-primary" onClick={() => window.location.reload()}>
          {t('common.reload')}
        </button>
      </div>
    )
  }
}
