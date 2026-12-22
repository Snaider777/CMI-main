import { Navigate, useLocation } from 'react-router-dom';
import { useStore } from '../state/context';

/** Sin sesión lleva a la entrada y recuerda a dónde iba la persona. */
export default function PrivateRoute({ children }) {
  const { user } = useStore();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  return children;
}
