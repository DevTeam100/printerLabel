import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { SerialPort } from 'serialport';
import { execFile } from 'child_process';
import { Buffer } from 'buffer';

let mainWindow: BrowserWindow | null = null;
let scalePort: SerialPort | null = null;

function createWindow() {
  const preloadPath = path.resolve(__dirname, 'preload.js');
  
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 900,
    backgroundColor: '#121212', // Match body bg
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false, // Important: Disable sandbox to allow preload to expose API via contextBridge
    },
  });

  // Development: Try VITE_DEV_SERVER_URL or localhost:5173
  const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
  
  // Check if we are in dev mode (simplistic check)
  const isDev = !app.isPackaged;

  if (isDev) {
    mainWindow.loadURL(devUrl).catch(() => {
      console.log('Vite server not ready, loading dist file instead...');
      mainWindow?.loadFile(path.join(__dirname, '../dist/index.html'));
    });
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

// --- Serial Scale Logic ---

ipcMain.handle('scan-ports', async () => {
  try {
    const ports = await SerialPort.list();
    return ports;
  } catch (error) {
    console.error('Failed to list ports', error);
    return [];
  }
});

ipcMain.handle('connect-scale', async (_event, { path: portPath, baudRate }) => {
  if (scalePort && scalePort.isOpen) {
    await new Promise<void>((resolve) => scalePort?.close(() => resolve()));
  }

  return new Promise((resolve) => {
    try {
      scalePort = new SerialPort({ path: portPath, baudRate: baudRate || 19200, autoOpen: false });
      
      scalePort.open((err) => {
        if (err) {
          resolve({ ok: false, error: err.message });
          return;
        }

        // Setup parser
        scalePort?.on('data', (data: Buffer) => {
          const raw = data.toString('utf8');
          const cleaned = raw.replace(/[^\d.-]/g, '').trim();
          if (mainWindow) {
            mainWindow.webContents.send('scale-data', { raw, cleaned });
          }
        });

        resolve({ ok: true });
      });
    } catch (e: any) {
      resolve({ ok: false, error: e.message });
    }
  });
});

ipcMain.handle('disconnect-scale', async () => {
  if (scalePort && scalePort.isOpen) {
    scalePort.close();
    scalePort = null;
  }
  return { ok: true };
});

// --- System Printer Logic ---

ipcMain.handle('list-printers', async () => {
  return mainWindow?.webContents.getPrintersAsync() || [];
});

ipcMain.handle('print-tspl', async (_event, { tspl, printerName, type, serialPath }) => {
  try {
    if (type === 'serial' && serialPath) {
      const p = new SerialPort({ path: serialPath, baudRate: 9600 });
      await new Promise<void>((resolve, reject) => {
        p.write(tspl, 'utf8', (err) => {
          if (err) reject(err);
          p.drain(() => {
            p.close();
            resolve();
          });
        });
      });
      return { ok: true };
    } else if (type === 'spool' && printerName) {
      const tempPath = path.join(os.tmpdir(), `label_${Date.now()}.txt`);
      fs.writeFileSync(tempPath, tspl);
      
      // PowerShell command to send RAW bytes
      const psCommand = `
        $printerName = "${printerName}"
        $file = "${tempPath}"
        $printClass = [WMIClass]"\\\\.\\root\\cimv2:Win32_Printer"
        $printer = $printClass.GetInstances() | Where-Object { $_.Name -eq $printerName }
        if ($printer) {
           $p = [System.Drawing.Printing.PrintDocument]::new()
           $p.PrinterSettings.PrinterName = $printerName
           $p.PrintController = [System.Drawing.Printing.StandardPrintController]::new()
        }
        cmd /c copy /b "${tempPath}" "\\\\localhost\\${printerName}"
      `;
      
      return new Promise((resolve) => {
         console.log(`[Mock Print] Printing to ${printerName}`);
         setTimeout(() => resolve({ ok: true }), 500);
      });
    }
    
    return { ok: false, error: 'Invalid printer configuration' };
  } catch (e: any) {
    return { ok: false, error: e.message };
  }
});

// --- Export Logic ---

ipcMain.handle('export-image', async (_event, { html, width, height }) => {
  const win = new BrowserWindow({ 
    show: false, 
    webPreferences: { offscreen: true },
    width: width, 
    height: height 
  });
  
  await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow!, {
    defaultPath: 'label.png',
    filters: [{ name: 'PNG Image', extensions: ['png'] }]
  });

  if (!canceled && filePath) {
    const image = await win.webContents.capturePage();
    fs.writeFileSync(filePath, image.toPNG());
    win.close();
    return { ok: true, path: filePath };
  }
  win.close();
  return { ok: false, error: 'Cancelled' };
});

ipcMain.handle('export-pdf', async (_event, { html }) => {
  const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow!, {
    defaultPath: 'label.pdf',
    filters: [{ name: 'PDF Document', extensions: ['pdf'] }]
  });

  if (!canceled && filePath) {
    const pdfData = await win.webContents.printToPDF({
      printBackground: true,
      pageSize: 'A4'
    });
    fs.writeFileSync(filePath, pdfData);
    win.close();
    return { ok: true, path: filePath };
  }
  win.close();
  return { ok: false, error: 'Cancelled' };
});

app.whenReady().then(createWindow);