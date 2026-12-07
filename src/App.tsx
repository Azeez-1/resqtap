import { EmergencyHome } from './pages/EmergencyHome';
import { ResponderConsole } from './pages/ResponderConsole';

export function App() {
  const pathname = typeof window !== 'undefined' ? window.location.pathname.replace(/\/+$/, '') || '/' : '/';

  if (pathname === '/responder') {
    return <ResponderConsole />;
  }

  return <EmergencyHome />;
}

export default App;

