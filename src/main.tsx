import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { CatalogProvider } from './context/CatalogContext.tsx';
import { CurrencyProvider } from './context/CurrencyContext.tsx';
import './index.css';

// Tier 1 Google Maps Platform quota defense for demo/free key
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const origError = console.error;
console.error = (...args: unknown[]) => {
  origError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <AuthProvider>
      <CurrencyProvider>
        <CatalogProvider>
          <App />
        </CatalogProvider>
      </CurrencyProvider>
    </AuthProvider>
  </ErrorBoundary>,
);
