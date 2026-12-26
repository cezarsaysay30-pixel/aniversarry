import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import './index.css';
import App from './App';

const AdminApp = lazy(() => import('./admin/AdminApp'));

const isAdminRoute = window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isAdminRoute ? (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#FAF6F4] text-sm text-[#713D4C]">
            Loading private dashboard...
          </div>
        }
      >
        <AdminApp />
      </Suspense>
    ) : (
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    )}
  </StrictMode>
);
