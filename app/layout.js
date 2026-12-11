import './styles.css';

export const metadata = {
  title: 'Workout Log',
  description: 'Log your sets and track progress by exercise.'
};

export default function Layout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
