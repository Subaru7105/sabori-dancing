import '@fontsource/dotgothic16/japanese-400.css';
import '@fontsource/dotgothic16/latin-400.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Session } from './app/session';
import { AudioManager } from './game/audio/audioManager';
import { App } from './ui/App';
import './ui/style.css';

const session = new Session(new AudioManager());

declare global {
  interface Window {
    __session?: Session;
  }
}
if (import.meta.env.DEV) window.__session = session;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App session={session} />
  </StrictMode>,
);
