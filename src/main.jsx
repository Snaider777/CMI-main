import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/encode-sans/wdth.css';
import './styles/tokens.css';
import './index.css';
import './styles/App.css';
import './styles/SidebarStyle.css';
import './styles/TreeGridTable.css';
import './styles/PanelStyle.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
