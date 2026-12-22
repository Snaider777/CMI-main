import { Link } from 'react-router-dom';
import { usePageTitle } from '../hooks/usePageTitle';

export default function NotFoundPage({ title = 'Esta página no existe', text = 'El enlace puede estar mal escrito o la página cambió de lugar.', nested = false }) {
  usePageTitle(title);
  const Title = nested ? 'h2' : 'h1';
  return (
    <div className="not-found">
      <Title tabIndex={-1}>{title}</Title>
      <p>{text}</p>
      <div className="page-actions">
        <Link to="/" className="button">Ver los objetivos</Link>
        <Link to="/panel" className="button button-quiet">Ir al panel</Link>
      </div>
    </div>
  );
}
