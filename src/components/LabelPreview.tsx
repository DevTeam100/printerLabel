import React, { useEffect, useRef } from 'react';
import { LabelData, LabelSize } from '../types';
import QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';
import { getLabelDimensionsPx } from '../utils/tsplGenerator';

interface Props {
  data: LabelData;
  size: LabelSize;
}

const LabelPreview: React.FC<Props> = ({ data, size }) => {
  const { width, height } = getLabelDimensionsPx(size);
  const canvasQrRef = useRef<HTMLCanvasElement>(null);
  const canvasBarRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasQrRef.current) {
      QRCode.toCanvas(canvasQrRef.current, data.qrText || 'EMPTY', {
        width: 120,
        margin: 1,
      }, (error) => { if (error) console.error(error); });
    }
  }, [data.qrText]);

  useEffect(() => {
    if (canvasBarRef.current && data.barcode) {
      try {
        JsBarcode(canvasBarRef.current, data.barcode, {
          format: 'CODE128',
          width: 2,
          height: 50,
          displayValue: true,
          fontSize: 14,
          margin: 0
        });
      } catch (e) {
        console.error("Invalid barcode", e);
      }
    }
  }, [data.barcode]);

  return (
    <div className="flex flex-col items-center">
      <div 
        id="label-preview-container"
        className="bg-white text-black relative shadow-2xl overflow-hidden"
        style={{ width: `${width}px`, height: `${height}px` }}
      >
        {/* Padding and Layout mimicking TSPL output */}
        <div className="p-4 h-full relative">
          
          {/* Top Section: QR & Barcode */}
          <div className="flex justify-between mb-4">
             <div className="flex flex-col items-center">
               <canvas ref={canvasQrRef} />
             </div>
             <div className="flex flex-col items-end">
               <canvas ref={canvasBarRef} />
             </div>
          </div>

          <hr className="border-black mb-4" />

          {/* Details */}
          <div className="space-y-2 font-mono text-sm">
            <div className="flex justify-between">
              <span className="font-bold">Product:</span>
              <span>{data.productName}</span>
            </div>
            
            <div className="flex justify-between text-xl font-bold border-b border-gray-300 pb-2">
              <span>WEIGHT:</span>
              <span>{data.weight}</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div>
                 <span className="block text-xs text-gray-500">Lot / Batch</span>
                 <span>{data.batch}</span>
               </div>
               <div>
                 <span className="block text-xs text-gray-500">Date</span>
                 <span>{data.date}</span>
               </div>
            </div>

            {/* RTL Section for Persian - Added Vazirmatn font class */}
            <div className="mt-4 pt-4 border-t border-black font-persian" dir="rtl">
              <div className="grid grid-cols-[80px_1fr] gap-2">
                <span className="font-bold text-gray-600">گیرنده:</span>
                <span className="truncate">{data.receiver}</span>
              </div>
              <div className="grid grid-cols-[80px_1fr] gap-2 text-xs">
                <span className="font-bold text-gray-600">آدرس:</span>
                <span className="truncate">{data.address}</span>
              </div>
               <div className="grid grid-cols-[80px_1fr] gap-2">
                <span className="font-bold text-gray-600">کد پستی:</span>
                <span className="truncate">{data.postal}</span>
              </div>
            </div>
          </div>

          <div className="absolute bottom-2 right-2 text-[10px] text-gray-400">
             {size} | Industrial TSPL
          </div>

        </div>
      </div>
      <p className="mt-2 text-gray-500 text-xs">
        Preview Dimensions: {width}px x {height}px
      </p>
    </div>
  );
};

export default LabelPreview;