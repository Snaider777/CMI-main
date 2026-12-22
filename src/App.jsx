import { Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import MainComponent from './components/global/MainComponent';
import Loading from './components/Loading';
import { ErrorBoundary } from './components/ErrorBoundary';
import LoginPage from './pages/LoginPage';
import PrivateRoute from './router/PrivateRoute';
import { SettingsProvider } from './state/SettingsProvider';
import { StoreProvider } from './state/StoreProvider';
import { ToastProvider } from './state/ToastProvider';

export default function App() {
  return (
    <SettingsProvider>
      <ErrorBoundary>
        <StoreProvider>
          <ToastProvider>
            <Suspense fallback={<Loading />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/*" element={<PrivateRoute><MainComponent /></PrivateRoute>} />
              </Routes>
            </Suspense>
          </ToastProvider>
        </StoreProvider>
      </ErrorBoundary>
    </SettingsProvider>
  );
}
