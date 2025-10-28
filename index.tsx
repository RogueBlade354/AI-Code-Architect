import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider } from './contexts/AuthContext';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ErrorBoundary>
  </React.StrictMode>
);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const origin = window.location.origin;

    // App Service Worker
    const mainSwUrl = `${origin}/sw.js`;
    navigator.serviceWorker.register(mainSwUrl).then(registration => {
      console.log('App Service Worker registered: ', registration);
    }).catch(registrationError => {
      console.log('App SW registration failed: ', registrationError);
    });
  });
}
