import type { PrinterInfo } from 'electron';

export type { PrinterInfo };

export interface LabelData {
  productName: string;
  batch: string;
  weight: string;
  qty: number;
  date: string;
  receiver: string; // Persian text
  address: string;
  postal: string;
  qrText: string;
  barcode: string;
}

export type LabelSize = '80x100' | '100x100';

export interface PrinterConfig {
  method: 'spool' | 'serial';
  printerName: string; // For spool
  serialPath: string;  // For serial
}

export interface SerialPortInfo {
  path: string;
  manufacturer?: string;
  serialNumber?: string;
  vendorId?: string;
  productId?: string;
}

declare global {
  interface Window {
    api: {
      scanPorts: () => Promise<SerialPortInfo[]>;
      connectScale: (path: string, baudRate: number) => Promise<{ ok: boolean; error?: string }>;
      disconnectScale: () => Promise<{ ok: boolean }>;
      onScaleData: (cb: (data: { raw: string; cleaned: string }) => void) => void;
      listPrinters: () => Promise<PrinterInfo[]>;
      printTspl: (config: { tspl: string; printerName?: string; type: 'spool'|'serial'; serialPath?: string }) => Promise<{ ok: boolean; error?: string }>;
      exportImage: (opts: { html: string; width: number; height: number }) => Promise<{ ok: boolean; path?: string }>;
      exportPdf: (opts: { html: string }) => Promise<{ ok: boolean; path?: string }>;
    };
  }
}