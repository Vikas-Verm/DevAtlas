import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('devatlas', {
  getMetadata: () => ipcRenderer.invoke('app.getMetadata'),
});
