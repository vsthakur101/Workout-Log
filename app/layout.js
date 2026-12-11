import './styles.css';
import { RegisterServiceWorker } from './register-service-worker';

export const metadata = {
  title: 'Workout Log',
  description: 'Log your sets and track progress by exercise.',
  appleWebApp: {
    capable: true,
    title: 'Workout Log'
  }
};

export const viewport = { themeColor: '#faf8f4' };

export default function Layout({ children }) {
  return <html lang="en"><body>{children}<RegisterServiceWorker /></body></html>;
}
