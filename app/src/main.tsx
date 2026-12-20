import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/app.css';
import App from './App';
import { initNative, isNative } from './lib/native';
import { startTranslation } from './i18n';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

startTranslation();
void initNative();

if (!isNative && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
}
