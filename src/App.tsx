import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/Toast';
import { Preloader } from './components/Preloader';
import { ScrollProgress } from './components/ScrollProgress';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { VirtualAssistant } from './components/VirtualAssistant';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { PropertyDetailPage } from './pages/PropertyDetailPage';
import { BrokersDirectoryPage } from './pages/BrokersDirectoryPage';
import { BrokerSitePage } from './pages/BrokerSitePage';
import { LandingPageView } from './pages/LandingPageView';
import { PrivacyPage } from './pages/PrivacyPage';
import { LoginPage } from './pages/LoginPage';
import { BrokerPanelPage } from './pages/BrokerPanelPage';
import { PlanSelectionPage } from './pages/PlanSelectionPage';
import { AdminPage } from './pages/AdminPage';

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

function PlatformLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <ScrollManager />
            <ScrollProgress />
            <Preloader />
            <VirtualAssistant />
            <div className="sa-grain" aria-hidden="true" />
            <Routes>
              <Route path="/" element={<PlatformLayout><HomePage /></PlatformLayout>} />
              <Route path="/imoveis" element={<PlatformLayout><CatalogPage /></PlatformLayout>} />
              <Route path="/imovel/:slug" element={<PlatformLayout><PropertyDetailPage /></PlatformLayout>} />
              <Route path="/corretores" element={<PlatformLayout><BrokersDirectoryPage /></PlatformLayout>} />
              <Route path="/privacidade" element={<PlatformLayout><PrivacyPage /></PlatformLayout>} />
              <Route path="/login" element={<PlatformLayout><LoginPage /></PlatformLayout>} />
              <Route path="/planos" element={<PlatformLayout><PlanSelectionPage /></PlatformLayout>} />
              <Route path="/painel" element={<BrokerPanelPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/corretor/:slug" element={<BrokerSitePage />} />
              <Route path="/corretor/:brokerSlug/imovel/:slug" element={<PropertyDetailPage brokerMode />} />
              <Route path="/oferta/:slug" element={<LandingPageView />} />
              <Route
                path="*"
                element={
                  <PlatformLayout>
                    <div className="max-w-xl mx-auto px-6 py-28 text-center">
                      <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-3">404</p>
                      <h1 className="font-display text-5xl text-[#0B3A6E] mb-4">Página não encontrada</h1>
                      <a
                        href="/"
                        className="inline-flex px-6 py-3 bg-[#0B3A6E] text-white text-sm font-semibold rounded-full hover:bg-[#0A4A8A]"
                      >
                        Voltar ao início
                      </a>
                    </div>
                  </PlatformLayout>
                }
              />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
