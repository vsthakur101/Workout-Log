'use client';

import { useEffect } from 'react';

export function RegisterServiceWorker() {
  useEffect(() => {
    if (!window.isSecureContext || !('serviceWorker' in navigator)) return;

    navigator.serviceWorker.register('/sw.js').catch(error => {
      console.warn('Workout Log could not register its service worker.', error);
    });
  }, []);

  return null;
}
