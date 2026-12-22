import { Component } from 'react';
import { save } from '../state/storage';

/** Última red. Si algo falla al dibujar, ofrece recargar o volver a los datos de demostración. */
export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Error al dibujar el tablero', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="crash">
        <h1>El tablero no pudo mostrarse</h1>
        <p>Recarga la página. Si vuelve a pasar, restaura los datos de demostración, con eso se borran los cambios guardados en este navegador.</p>
        <div className="page-actions">
          <button type="button" className="button" onClick={() => window.location.reload()}>Recargar</button>
          <button
            type="button"
            className="button button-quiet"
            onClick={() => {
              save('datos', null);
              window.location.assign(import.meta.env.BASE_URL);
            }}
          >
            Restaurar datos
          </button>
        </div>
      </main>
    );
  }
}
