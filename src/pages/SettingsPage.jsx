import { useState } from 'react';
import { Monitor, Moon, RotateCcw, Rows2, Rows4, Sun } from 'lucide-react';
import { Dialog } from '../components/ui/Dialog';
import { Field, PageHeader, Segmented } from '../components/ui';
import { MONTHS, PERIOD } from '../data/seed';
import { usePageTitle } from '../hooks/usePageTitle';
import { useSettings, useStore, useToast } from '../state/context';

export default function SettingsPage() {
  usePageTitle('Ajustes');
  const { settings, update } = useSettings();
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [asking, setAsking] = useState(false);

  return (
    <>
      <PageHeader title="Ajustes" intro="Se guardan en este navegador." />
      <div className="settings">
        <section>
          <div><h2>Apariencia</h2><p>Sistema sigue el tema de tu equipo.</p></div>
          <Segmented
            label="Apariencia"
            name="tema"
            value={settings.theme}
            onChange={(theme) => update({ theme })}
            options={[
              { value: 'light', label: 'Claro', icon: <Sun aria-hidden="true" /> },
              { value: 'dark', label: 'Oscuro', icon: <Moon aria-hidden="true" /> },
              { value: 'system', label: 'Sistema', icon: <Monitor aria-hidden="true" /> },
            ]}
          />
        </section>
        <section>
          <div><h2>Densidad de la tabla</h2><p>Compacta muestra más objetivos sin desplazarse.</p></div>
          <Segmented
            label="Densidad de la tabla"
            name="densidad"
            value={settings.density}
            onChange={(density) => update({ density })}
            options={[
              { value: 'comoda', label: 'Cómoda', icon: <Rows2 aria-hidden="true" /> },
              { value: 'compacta', label: 'Compacta', icon: <Rows4 aria-hidden="true" /> },
            ]}
          />
        </section>
        <section>
          <div><h2>Fecha de corte</h2><p>El plan y los estados se comparan contra esta fecha.</p></div>
          <Field label="Fecha de corte" className="settings-date">
            {(props) => (
              <input
                {...props}
                type="date"
                className="input"
                min={`${MONTHS[1]}-01`}
                max={PERIOD.due}
                value={state.cutoff}
                onChange={(event) => {
                  const { value, validity } = event.target;
                  if (value && validity.valid) dispatch({ type: 'cutoff', value });
                }}
              />
            )}
          </Field>
        </section>
        <section>
          <div><h2>Datos de demostración</h2><p>Vuelve al estado inicial y borra lo que hayas cambiado.</p></div>
          <button type="button" className="button button-quiet" onClick={() => setAsking(true)}><RotateCcw aria-hidden="true" /> Restaurar datos</button>
        </section>
      </div>
      {asking && (
        <Dialog title="Restaurar los datos" onClose={() => setAsking(false)} size="s" role="alertdialog">
          <p>Se perderán los objetivos, tareas, notas y cuentas que hayas creado o cambiado en este navegador. No se puede deshacer.</p>
          <div className="dialog-actions">
            <button type="button" className="button button-quiet" data-autofocus onClick={() => setAsking(false)}>Cancelar</button>
            <button
              type="button"
              className="button button-danger"
              onClick={() => {
                dispatch({ type: 'reset' });
                setAsking(false);
                toast.show('Se restauraron los datos de demostración.');
              }}
            >
              Restaurar
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
