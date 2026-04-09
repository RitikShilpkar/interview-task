import { useAuth } from './context/AuthContext';
import { LoginPage } from './components/Auth/LoginPage';
import { Board } from './components/Board/Board';

// Set VITE_BOARD_ID in .env after creating a board via POST /boards
const DEMO_BOARD_ID = import.meta.env.VITE_BOARD_ID ?? '';

export default function App() {
  const { token } = useAuth();

  if (!token) return <LoginPage />;
  if (!DEMO_BOARD_ID) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <p className="text-gray-500 dark:text-gray-400">
          Set <code className="mx-1 font-mono bg-gray-100 dark:bg-gray-800 px-1 rounded">VITE_BOARD_ID</code> in{' '}
          <code className="font-mono">frontend/.env</code>
        </p>
      </div>
    );
  }

  return <Board boardId={DEMO_BOARD_ID} />;
}
