import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = error.message || 'Ocorreu um erro inesperado na exibição.';
    try {
      const parsed = JSON.parse(message);
      if (parsed && typeof parsed.error === 'string') {
        message = parsed.error;
      }
    } catch {
      // plain string
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F9FC] flex items-center justify-center px-6">
          <div className="max-w-lg w-full bg-white border border-[#E2E8F0] p-10">
            <p className="text-xs tracking-[0.18em] uppercase text-[#1E6BB8] mb-3">Aviso de sistema</p>
            <h1 className="font-display text-4xl text-[#0B3A6E] mb-4">Algo interrompeu esta tela</h1>
            <p className="text-sm text-[#64748B] leading-relaxed mb-8">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#0B3A6E] text-white text-sm font-medium hover:bg-[#0A4A8A] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Recarregar página
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
