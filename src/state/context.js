import { createContext, useContext } from 'react';

export const StoreContext = createContext(null);
export const useStore = () => useContext(StoreContext);

export const SettingsContext = createContext(null);
export const useSettings = () => useContext(SettingsContext);

export const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);
