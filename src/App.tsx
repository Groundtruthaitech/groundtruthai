/**
 * App — route table (design.md §9). CHILDREN pattern: Layout renders
 * `{children}` and wraps <Routes> (react-dev.md "Layout + routing contract").
 * Layout auto-bypasses the shell on `/` (home has its own minimal nav).
 */
import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from '@/components/Layout';

const Home = lazy(() => import('@/pages/Home'));
const Console = lazy(() => import('@/pages/Console'));
const Scan = lazy(() => import('@/pages/Scan'));
const Viewer = lazy(() => import('@/pages/Viewer'));
const Layers = lazy(() => import('@/pages/Layers'));
const Anomalies = lazy(() => import('@/pages/Anomalies'));
const Reports = lazy(() => import('@/pages/Reports'));
const Integrity = lazy(() => import('@/pages/Integrity'));
const Export = lazy(() => import('@/pages/Export'));
const Settings = lazy(() => import('@/pages/Settings'));

function RouteFallback() {
  return <div role="status" className="flex min-h-[50vh] items-center justify-center font-mono text-xs uppercase tracking-label text-gt-cyan">Loading module…</div>;
}

export default function App() {
  return (
    <Layout>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/console" element={<Console />} />
          <Route path="/scan" element={<Scan />} />
          <Route path="/viewer" element={<Viewer />} />
          <Route path="/layers" element={<Layers />} />
          <Route path="/anomalies" element={<Anomalies />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/integrity" element={<Integrity />} />
          <Route path="/export" element={<Export />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
