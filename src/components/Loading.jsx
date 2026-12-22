import logo from '../img/logo-uso.webp';

export default function Loading({ label = 'Cargando' }) {
  return (
    <div className="loading" role="status">
      <img src={logo} alt="" width="48" height="56" />
      <p>{label}</p>
      <span className="loading-bar" aria-hidden="true" />
    </div>
  );
}
