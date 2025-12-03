import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  scanPorts: () => ipcRenderer.invoke('scan-ports'),
  connectScale: (path: string, baudRate: number) => ipcRenderer.invoke('connect-scale', { path, baudRate }),
  disconnectScale: () => ipcRenderer.invoke('disconnect-scale'),
  onScaleData: (callback: (data: { raw: string; cleaned: string }) => void) => 
    ipcRenderer.on('scale-data', (_event, value) => callback(value)),
  
  listPrinters: () => ipcRenderer.invoke('list-printers'),
  printTspl: (data: any) => ipcRenderer.invoke('print-tspl', data),
  
  exportImage: (data: any) => ipcRenderer.invoke('export-image', data),
  exportPdf: (data: any) => ipcRenderer.invoke('export-pdf', data),
});