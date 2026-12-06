/**
 * Print Barcode Modal - Professional POS Style
 *
 * Features:
 * - Live barcode preview
 * - Quantity selector (1-100)
 * - Uses printer settings from store
 */

import { useDialog } from "../ui/useDialog";
import React, { useState } from 'react';
import { X, Printer, Plus, Minus } from 'lucide-react';
import { Button } from '../ui';
import { BarcodePreview } from '../barcode/BarcodePreview';
import { usePrinterConfigStore } from '../../stores/printerConfigStore';

export interface PrintBarcodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPrint: (quantity: number) => void | Promise<void>;
  product: {
    name: string;
    sku: string;
    price: number;
  };
}

export function PrintBarcodeModal({
  isOpen,
  onClose,
  onPrint,
  product,
}: PrintBarcodeModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [isPrinting, setIsPrinting] = useState(false);
  const printerConfig = usePrinterConfigStore();
  const panelRef = useDialog<HTMLDivElement>(isOpen, onClose);

  if (!isOpen) return null;

  const handlePrint = async () => {
    setIsPrinting(true);
    try {
      await onPrint(quantity);
      onClose();
    } catch (error) {
      console.error('❌ MODAL: Print error:', error);
      // Re-throw error so parent component can show toast
      throw error;
    } finally {
      setIsPrinting(false);
    }
  };

  const incrementQuantity = () => {
    if (quantity < 100) setQuantity(quantity + 1);
  };

  const decrementQuantity = () => {
    if (quantity > 1) setQuantity(quantity - 1);
  };

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value) || 1;
    setQuantity(Math.min(100, Math.max(1, value)));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" dir="rtl">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black bg-opacity-50"
        onClick={onClose}
      />

      {/* Modal */}
      <div ref={panelRef} role="dialog" aria-modal="true" tabIndex={-1} className="relative w-full max-w-sm rounded-t-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl outline-none sm:mx-4 sm:rounded-2xl sm:pb-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900">طباعة باركود</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preview */}
        <div className="mb-4">
          <div className="flex justify-center bg-gray-50 rounded-lg p-4">
            <BarcodePreview
              barcode={product.sku}
              productName={product.name}
              labelWidth={printerConfig.labelWidth}
              labelHeight={printerConfig.labelHeight}
              barcodeFormat={printerConfig.barcodeFormat}
              barcodeHeight={printerConfig.barcodeHeight}
              barcodeWidth={printerConfig.barcodeWidth}
              fontSize={printerConfig.labelFontSize}
              showBarcodeText={printerConfig.showBarcodeText}
              scale={1.5}
              showBorder={true}
            />
          </div>
        </div>

        {/* Quantity Selector */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            عدد النسخ
          </label>
          <div className="flex items-center gap-2">
            <button
              onClick={decrementQuantity}
              disabled={quantity <= 1}
              className="w-9 h-9 flex items-center justify-center bg-gray-100 hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-300 rounded-lg transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>

            <input
              type="number"
              min="1"
              max="100"
              value={quantity}
              onChange={handleQuantityChange}
              className="min-w-0 flex-1 text-center text-xl font-bold border-2 border-gray-300 rounded-lg py-1 focus:outline-none focus:border-primary-500"
            />

            <button
              onClick={incrementQuantity}
              disabled={quantity >= 100}
              className="w-9 h-9 flex items-center justify-center bg-gray-100 hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-300 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            onClick={onClose}
            variant="secondary"
            className="flex-1"
            disabled={isPrinting}
          >
            إلغاء
          </Button>
          <Button
            onClick={handlePrint}
            className="flex-1 bg-primary-600 hover:bg-primary-700"
            disabled={isPrinting}
          >
            <Printer className="w-5 h-5 ml-2" />
            {isPrinting ? 'جاري الطباعة...' : `طباعة (${quantity})`}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default PrintBarcodeModal;
