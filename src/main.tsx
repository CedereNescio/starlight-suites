import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

if (
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('simSafeArea') === '1'
) {
  document.documentElement.style.setProperty('--sat', '59px');
  document.documentElement.style.setProperty('--sab', '34px');
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
