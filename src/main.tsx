import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import { LocalAuthProvider } from './auth/LocalAuthContext';
import { AppErrorBoundary } from './components/common/AppErrorBoundary';
import { initializePwa } from './pwa';
import './index.css';

initializePwa();

const queryClient = new QueryClient({
  defaultOptions: { queries: {
    staleTime: 5 * 60 * 1000, gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false, refetchOnReconnect: false,
  } },
});
document.title = 'Shadikabbo | Matrimonial Platform in Bangladesh and Abroad';
const description = 'Find matrimonial profiles in Bangladesh and abroad with Shadikabbo. Browse biodata, explore matchmaking services, read platform reviews, and register online.';
const descriptionMeta = document.querySelector('meta[name="description"]') || document.createElement('meta');
descriptionMeta.setAttribute('name', 'description');
descriptionMeta.setAttribute('content', description);
document.head.appendChild(descriptionMeta);
for (const [property, content] of [
  ['og:title', 'Shadikabbo | Matrimonial Platform in Bangladesh and Abroad'],
  ['og:description', description], ['og:type', 'website'],
  ['og:url', 'https://shadikabbo.com/'],
]) {
  const meta = document.querySelector(`meta[property="${property}"]`) || document.createElement('meta');
  meta.setAttribute('property', property);
  meta.setAttribute('content', content);
  document.head.appendChild(meta);
}
let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
if (!canonical) {
  canonical = document.createElement('link');
  canonical.rel = 'canonical';
  document.head.appendChild(canonical);
}
canonical.href = 'https://shadikabbo.com/';

createRoot(document.getElementById('root')!).render(
  <StrictMode><AppErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <LocalAuthProvider><App /></LocalAuthProvider>
    </QueryClientProvider>
  </AppErrorBoundary></StrictMode>,
);
