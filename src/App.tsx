import React, { useState, useEffect, useCallback } from 'react';
import { Settings, Printer, Scale, Download, RefreshCw, AlertCircle, Loader2 } from 'lucide-react';
import { LabelData, LabelSize, PrinterConfig, SerialPortInfo, PrinterInfo } from './types';
import LabelPreview from './components/LabelPreview';
import { generateTSPL, getLabelDimensionsPx } from './utils/tsplGenerator';

const App: React.FC = () => {
  // --- State ---
  const [ports, setPorts] = useState<SerialPortInfo[]>([]);
  const [printers, setPrinters] = useState<PrinterInfo[]>([]);
  const [connectedPort, setConnectedPort] = useState<string | null>(null);
  const [apiReady, setApiReady] = useState(false);
  
  const [labelSize, setLabelSize] = useState<LabelSize>('80x100');
  
  const [printerConfig, setPrinterConfig] = useState<PrinterConfig>({
    method: 'spool',
    printerName: '',
    serialPath: ''
  });

  const [formData, setFormData] = useState<LabelData>({
    productName: 'Industrial Widget A',
    batch: 'LOT-2024-X',
    weight: '0.00',
    qty: 1,
    date: new Date().toISOString().split('T')[0],
    receiver: 'شرکت نمونه تهران',
    address: 'تهران، خیابان آزادی، پلاک ۱',
    postal: '1234567890',
    qrText: 'https://tracking.sys/id/12345',
    barcode: 'ORG-8842-11'
  });

  const [logs, setLogs] = useState<{msg: string, type: 'info'|'error'}[]>([]);

  // --- Helpers ---
  const log = (msg: string, type: 'info'|'error' = 'info') => {
    setLogs(prev => [...prev.slice(-49), { msg: `[${new Date().toLocaleTimeString()}] ${msg}`, type }]);
  };

  // --- Effects ---
  useEffect(() => {
    // Safety check: ensure window.api exists
    if (!window.api) {
      console.warn('Electron API not found. Waiting for bridge...');
      return;
    }

    setApiReady(true);
    refreshPorts();
    refreshPrinters();

    // Scale Data Listener
    window.api.onScaleData((data) => {
      // Auto-update weight if it's a valid number
      if (data.cleaned && !isNaN(parseFloat(data.cleaned))) {
        setFormData(prev => ({ ...prev, weight: data.cleaned }));
      }
    });

    return () => { 
      if (window.api) window.api.disconnectScale(); 
    };
  }, []);

  const refreshPorts = async () => {
    if (!window.api) return;
    try {
      const p = await window.api.scanPorts();
      setPorts(p);
    } catch(e) { console.error(e); }
  };

  const refreshPrinters = async () => {
    if (!window.api) return;
    try {
      const p = await window.api.listPrinters();
      setPrinters(p);
      if (p.length > 0 && !printerConfig.printerName) {
        setPrinterConfig(prev => ({ ...prev, printerName: p[0].name }));
      }
    } catch(e) { console.error(e); }
  };

  const handleConnectScale = async (path: string) => {
    if (!window.api) return;
    if (connectedPort === path) {
      await window.api.disconnectScale();
      setConnectedPort(null);
      log('Scale disconnected');
    } else {
      const res = await window.api.connectScale(path, 19200);
      if (res.ok) {
        setConnectedPort(path);
        log(`Connected to scale on ${path}`);
      } else {
        log(`Failed to connect: ${res.error}`, 'error');
      }
    }
  };

  const handlePrint = async () => {
    if (!window.api) return;
    const tspl = generateTSPL(formData, labelSize);
    log(`Sending print job via ${printerConfig.method}...`);
    
    const res = await window.api.printTspl({
      tspl,
      type: printerConfig.method,
      printerName: printerConfig.printerName,
      serialPath: printerConfig.serialPath
    });

    if (res.ok) log('Print job sent successfully');
    else log(`Print failed: ${res.error}`, 'error');
  };

  const handleExport = async (type: 'pdf' | 'png') => {
    if (!window.api) return;
    const previewEl = document.getElementById('label-preview-container');
    if (!previewEl) return;

    const html = `
      <html>
        <head>
          <script src="https://cdn.tailwindcss.com"></script>
          <link href="https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.0.3/misc/Farsi-Digits/font-face.css" rel="stylesheet" type="text/css" />
          <style> body { margin: 0; padding: 0; } </style>
        </head>
        <body>
          ${previewEl.outerHTML}
        </body>
      </html>
    `;

    if (type === 'png') {
       const dim = getLabelDimensionsPx(labelSize);
       const res = await window.api.exportImage({ html, width: dim.width, height: dim.height });
       if(res.ok) log(`Exported PNG to ${res.path}`);
    } else {
       const res = await window.api.exportPdf({ html });
       if(res.ok) log(`Exported PDF to ${res.path}`);
    }
  };

  const handleInput = (field: keyof LabelData, val: string | number) => {
    setFormData(prev => ({ ...prev, [field]: val }));
  };

  if (!apiReady) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-[#121212] text-gray-400 gap-4">
        <Loader2 className="animate-spin text-yellow-500" size={48} />
        <div className="text-xl font-mono">Initializing System Interface...</div>
        <div className="text-sm opacity-50">Checking Bridge Connection</div>
      </div>
    );
  }

  // --- Render ---
  return (
    <div className="h-screen flex flex-col bg-industrial-900 text-gray-200 overflow-hidden">
      {/* Header */}
      <header className="h-14 bg-industrial-800 border-b border-industrial-700 flex items-center px-6 justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Printer className="text-industrial-accent" />
          <h1 className="font-bold text-lg tracking-wide">TSPL <span className="text-industrial-accent">LABEL MASTER</span></h1>
        </div>
        <div className="flex gap-2 text-xs font-mono text-gray-500">
          <span>v2.0.0</span>
          <span>ELECTRON / REACT</span>
        </div>
      </header>

      {/* Main Grid */}
      <div className="flex-1 grid grid-cols-12 gap-0 overflow-hidden">
        
        {/* Left Panel: Preview & Scale (7 cols) */}
        <div className="col-span-7 flex flex-col border-r border-industrial-700 bg-industrial-900/50 p-6 overflow-y-auto">
          
          {/* Scale Section */}
          <div className="bg-industrial-800 rounded-lg p-4 border border-industrial-700 mb-6 shadow-lg">
            <div className="flex justify-between items-center mb-4">
              <h2 className="flex items-center gap-2 font-semibold text-industrial-accent">
                <Scale size={18} /> Scale Integration
              </h2>
              <button onClick={refreshPorts} className="p-1 hover:bg-industrial-700 rounded"><RefreshCw size={14}/></button>
            </div>
            
            <div className="flex gap-4 items-end">
               <div className="flex-1">
                 <label className="text-xs text-gray-500 mb-1 block">Active Port</label>
                 <select 
                   className="w-full bg-industrial-900 border border-industrial-600 rounded p-2 text-sm focus:border-industrial-accent outline-none"
                   value={connectedPort || ''}
                   onChange={(e) => handleConnectScale(e.target.value)}
                 >
                   <option value="">Select Serial Port...</option>
                   {ports.map(p => (
                     <option key={p.path} value={p.path}>{p.path} {p.manufacturer ? `- ${p.manufacturer}` : ''}</option>
                   ))}
                 </select>
               </div>
               
               <div className="flex-1">
                  <label className="text-xs text-gray-500 mb-1 block">Live Weight</label>
                  <div className="bg-black font-mono text-3xl text-green-500 p-2 rounded border border-industrial-600 text-right tracking-wider">
                    {formData.weight} <span className="text-sm text-gray-600">kg</span>
                  </div>
               </div>
            </div>
          </div>

          {/* Preview Section */}
          <div className="flex-1 flex flex-col items-center justify-center bg-industrial-800/30 rounded-lg border-2 border-dashed border-industrial-700 p-8">
            <LabelPreview data={formData} size={labelSize} />
          </div>
          
          {/* Action Bar */}
          <div className="mt-6 flex gap-4 justify-center">
            <button onClick={() => handleExport('pdf')} className="flex items-center gap-2 px-4 py-2 bg-industrial-700 hover:bg-industrial-600 rounded transition text-sm">
              <Download size={16} /> Save PDF
            </button>
            <button onClick={() => handleExport('png')} className="flex items-center gap-2 px-4 py-2 bg-industrial-700 hover:bg-industrial-600 rounded transition text-sm">
              <Download size={16} /> Save PNG
            </button>
          </div>

        </div>

        {/* Right Panel: Form & Settings (5 cols) */}
        <div className="col-span-5 bg-industrial-800 p-6 flex flex-col overflow-y-auto">
          
          <div className="mb-6">
            <h2 className="text-lg font-semibold mb-4 border-b border-industrial-700 pb-2">Label Details</h2>
            <div className="space-y-4">
              
              <div className="grid grid-cols-2 gap-4">
                 <div className="form-group">
                    <label className="text-xs text-gray-400">Product Name</label>
                    <input type="text" value={formData.productName} onChange={e => handleInput('productName', e.target.value)} 
                           className="w-full bg-industrial-900 border border-industrial-600 rounded p-2 focus:border-industrial-accent outline-none" />
                 </div>
                 <div className="form-group">
                    <label className="text-xs text-gray-400">Batch / Lot</label>
                    <input type="text" value={formData.batch} onChange={e => handleInput('batch', e.target.value)} 
                           className="w-full bg-industrial-900 border border-industrial-600 rounded p-2 focus:border-industrial-accent outline-none" />
                 </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div className="form-group">
                    <label className="text-xs text-gray-400">Date</label>
                    <input type="date" value={formData.date} onChange={e => handleInput('date', e.target.value)} 
                           className="w-full bg-industrial-900 border border-industrial-600 rounded p-2 focus:border-industrial-accent outline-none" />
                 </div>
                 <div className="form-group">
                    <label className="text-xs text-gray-400">Barcode (Code128)</label>
                    <input type="text" value={formData.barcode} onChange={e => handleInput('barcode', e.target.value)} 
                           className="w-full bg-industrial-900 border border-industrial-600 rounded p-2 font-mono text-sm" />
                 </div>
              </div>

              <div className="form-group">
                  <label className="text-xs text-gray-400">QR Content</label>
                  <input type="text" value={formData.qrText} onChange={e => handleInput('qrText', e.target.value)} 
                         className="w-full bg-industrial-900 border border-industrial-600 rounded p-2 font-mono text-sm" />
              </div>

              <div className="p-3 bg-industrial-700/30 rounded border border-industrial-600/50">
                 <p className="text-xs text-gray-500 mb-2 uppercase font-bold tracking-wider">RTL / Persian Support</p>
                 <div className="space-y-3">
                   <input type="text" dir="rtl" placeholder="گیرنده" value={formData.receiver} onChange={e => handleInput('receiver', e.target.value)} 
                          className="w-full bg-industrial-900 border border-industrial-600 rounded p-2 text-right font-persian" />
                   <input type="text" dir="rtl" placeholder="آدرس" value={formData.address} onChange={e => handleInput('address', e.target.value)} 
                          className="w-full bg-industrial-900 border border-industrial-600 rounded p-2 text-right font-persian" />
                   <input type="text" placeholder="Postal Code" value={formData.postal} onChange={e => handleInput('postal', e.target.value)} 
                          className="w-full bg-industrial-900 border border-industrial-600 rounded p-2" />
                 </div>
              </div>

            </div>
          </div>

          <div className="mt-auto">
            <h2 className="text-lg font-semibold mb-4 border-b border-industrial-700 pb-2">Print Configuration</h2>
            
            <div className="space-y-4 mb-6">
              <div>
                <label className="text-xs text-gray-400 block mb-1">Label Size</label>
                <div className="flex gap-2">
                  <button onClick={() => setLabelSize('80x100')} className={`flex-1 py-2 text-xs rounded border ${labelSize==='80x100' ? 'bg-industrial-accent text-black border-transparent font-bold' : 'border-industrial-600 hover:bg-industrial-700'}`}>80mm x 100mm</button>
                  <button onClick={() => setLabelSize('100x100')} className={`flex-1 py-2 text-xs rounded border ${labelSize==='100x100' ? 'bg-industrial-accent text-black border-transparent font-bold' : 'border-industrial-600 hover:bg-industrial-700'}`}>100mm x 100mm</button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                   <label className="text-xs text-gray-400 block mb-1">Method</label>
                   <select 
                    value={printerConfig.method}
                    onChange={e => setPrinterConfig(p => ({...p, method: e.target.value as any}))}
                    className="w-full bg-industrial-900 border border-industrial-600 rounded p-2 text-sm"
                   >
                     <option value="spool">System Spooler</option>
                     <option value="serial">Direct Serial</option>
                   </select>
                </div>
                <div>
                   <label className="text-xs text-gray-400 block mb-1">Target Device</label>
                   {printerConfig.method === 'spool' ? (
                     <select 
                       value={printerConfig.printerName}
                       onChange={e => setPrinterConfig(p => ({...p, printerName: e.target.value}))}
                       className="w-full bg-industrial-900 border border-industrial-600 rounded p-2 text-sm"
                     >
                       <option value="">Select Printer...</option>
                       {printers.map(pr => <option key={pr.name} value={pr.name}>{pr.name}</option>)}
                     </select>
                   ) : (
                     <select 
                       value={printerConfig.serialPath}
                       onChange={e => setPrinterConfig(p => ({...p, serialPath: e.target.value}))}
                       className="w-full bg-industrial-900 border border-industrial-600 rounded p-2 text-sm"
                     >
                       <option value="">Select COM Port...</option>
                       {ports.map(pt => <option key={pt.path} value={pt.path}>{pt.path}</option>)}
                     </select>
                   )}
                </div>
              </div>
            </div>

            <button 
              onClick={handlePrint}
              disabled={!printerConfig.printerName && !printerConfig.serialPath}
              className="w-full py-4 bg-industrial-accent hover:bg-industrial-accentHover disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold text-lg rounded shadow-lg flex items-center justify-center gap-2 transition"
            >
              <Printer /> PRINT LABEL
            </button>
          </div>

        </div>

      </div>

      {/* Footer Logs */}
      <div className="h-32 bg-black border-t border-industrial-700 p-2 font-mono text-xs overflow-y-auto">
        {logs.map((l, i) => (
          <div key={i} className={`${l.type === 'error' ? 'text-red-400' : 'text-green-400/80'}`}>
            {l.msg}
          </div>
        ))}
        {logs.length === 0 && <div className="text-gray-700 italic">System Ready. Waiting for inputs...</div>}
      </div>
    </div>
  );
};

export default App;