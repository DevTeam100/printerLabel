import { LabelData, LabelSize } from '../types';
import { reshapePersian } from './persian';

export const generateTSPL = (data: LabelData, size: LabelSize): string => {
  const [width, height] = size.split('x').map(Number);
  
  // Basic sanitization (escape quotes)
  const clean = (str: string) => (str || '').replace(/"/g, '\\"');

  // Apply reshaping for Persian text
  // TSPL printers generally expect "Visual LTR" for RTL languages.
  // This means the characters must be shaped and then the string reversed,
  // while keeping numbers/English in correct LTR sub-blocks.
  const receiverRTL = reshapePersian(data.receiver);
  const addressRTL = reshapePersian(data.address);

  // TSPL Commands
  return `
SIZE ${width} mm, ${height} mm
GAP 2 mm, 0 mm
DIRECTION 1
CLS
QRCODE 20,20,L,6,A,0,M2,S7,"${clean(data.qrText)}"
BARCODE 220,30,"128",60,1,0,2,2,"${clean(data.barcode)}"
TEXT 220,100,"3",0,1,1,"${clean(data.barcode)}"
TEXT 300,140,"3",0,1,1,"Sender: Industrial Corp"
TEXT 30,260,"3",0,1,1,"Receiver: ${clean(receiverRTL)}"
TEXT 30,290,"3",0,1,1,"Address: ${clean(addressRTL)}"
TEXT 30,320,"3",0,1,1,"Postal: ${clean(data.postal)}"
TEXT 30,360,"3",0,1,1,"WEIGHT: ${clean(data.weight)} kg"
TEXT 30,400,"3",0,1,1,"DATE: ${clean(data.date)}  LOT: ${clean(data.batch)}"
PRINT 1
  `.trim();
};

export const getLabelDimensionsPx = (size: LabelSize): { width: number; height: number } => {
  // Screen approximation: 1mm ~ 3.78px
  const [w, h] = size.split('x').map(Number);
  const scale = 3.78;
  return { width: Math.round(w * scale), height: Math.round(h * scale) };
};
