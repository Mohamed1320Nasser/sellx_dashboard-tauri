/** Printers tab: which installed printer prints each kind of document */

import React, { useState, useEffect } from 'react';
import { RefreshCw, Printer, Info, Receipt, ShoppingCart, Tag, FileText, CreditCard, Check } from 'lucide-react';
import { Card, Select } from '../ui';
import { usePrinterConfigStore, type PrinterType } from '../../stores/printerConfigStore';
import { listSystemPrinters } from '../../services/printService';
import { isTauri } from '../../services/tauriBridge';
import toast from 'react-hot-toast';
import { PrinterModeCard } from './PrinterModeCard';

// Printer types with Arabic labels and icons (like Sultana's PRINTER_ROLES)
const PRINTER_TYPES: {
  type: PrinterType;
  label: string;
  description: string;
  icon: React.ReactElement;
  color: string;
}[] = [
  {
    type: 'receipt',
    label: 'طابعة الفواتير',
    description: 'فواتير البيع الرئيسية (نقاط البيع)',
    icon: <Receipt className="w-5 h-5" />,
    color: 'from-primary-500 to-primary-600',
  },
  {
    type: 'purchase',
    label: 'طابعة المشتريات',
    description: 'فواتير المشتريات من الموردين',
    icon: <ShoppingCart className="w-5 h-5" />,
    color: 'from-green-500 to-green-600',
  },
  {
    type: 'barcode',
    label: 'طابعة الباركود',
    description: 'ملصقات الباركود للمنتجات',
    icon: <Tag className="w-5 h-5" />,
    color: 'from-orange-500 to-orange-600',
  },
  {
    type: 'quote',
    label: 'طابعة عروض الأسعار',
    description: 'عروض الأسعار والتقديرات',
    icon: <FileText className="w-5 h-5" />,
    color: 'from-primary-500 to-primary-700',
  },
  {
    type: 'payment',
    label: 'طابعة الدفعات',
    description: 'إيصالات الدفع للعملاء',
    icon: <CreditCard className="w-5 h-5" />,
    color: 'from-pink-500 to-pink-600',
  },
];

export const AssignmentTab: React.FC = () => {
  // A choice goes straight into the settings; the page's "حفظ الإعدادات" button saves them
  const assignments = usePrinterConfigStore((s) => s.printerAssignments);
  const setAssignments = usePrinterConfigStore((s) => s.setPrinterAssignments);
  const [printers, setPrinters] = useState<string[]>([]);
  const [loadingPrinters, setLoadingPrinters] = useState(true);

  const loadPrinters = async () => {
    setLoadingPrinters(true);
    try {
      const list = await listSystemPrinters();
      setPrinters(Array.isArray(list) ? list : []);
    } catch (e) {
      console.error('Failed to load printers:', e);
      toast.error('فشل تحميل قائمة الطابعات');
      setPrinters([]);
    } finally {
      setLoadingPrinters(false);
    }
  };

  useEffect(() => {
    loadPrinters();
  }, []);

  const handleChange = (type: PrinterType, value: string) => setAssignments({ ...assignments, [type]: value });

  // The receipt printer for every paper document; the label printer stays as it is
  const handleAssignToAll = () => {
    const receipt = assignments.receipt || printers[0];
    if (!receipt) return;
    setAssignments({ ...assignments, receipt, purchase: receipt, quote: receipt, payment: receipt });
    toast.success(`«${receipt}» لكل الفواتير والإيصالات. اضغط «حفظ الإعدادات»`);
  };

  const printerOptions = [{ value: '', label: '— لم يتم التحديد —' }, ...printers.map((p) => ({ value: p, label: p }))];

  if (!isTauri) {
    return (
      <Card className="p-6">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 flex-shrink-0 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center">
            <Printer className="w-5 h-5 text-white" />
          </div>
          <div className="space-y-1 text-sm text-gray-600">
            <h3 className="text-lg font-semibold text-gray-900">الطباعة من المتصفح</h3>
            <p>في نسخة المتصفح، زر «طباعة» يفتح نافذة الطباعة العادية، واختار منها الطابعة (الحرارية أو العادية) مرة واحدة والمتصفح يفتكرها.</p>
            <p>تعيين طابعة لكل نوع، والطباعة المباشرة من غير نافذة، وطباعة الباركود متاحة في تطبيق الكمبيوتر.</p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center">
              <Printer className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">تعيينات الطابعات<span className="mr-2 rounded-full bg-gray-100 px-2 py-0.5 align-middle text-xs font-medium text-gray-600">لهذا الجهاز فقط</span></h3>
              <p className="text-sm text-gray-600">اختر طابعة لكل نوع. يمكن استخدام نفس الطابعة لأكثر من نوع.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {printers.length > 0 && (
              <button
                type="button"
                onClick={handleAssignToAll}
                className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                طابعة الفواتير للكل
              </button>
            )}
            <button
              type="button"
              onClick={loadPrinters}
              disabled={loadingPrinters}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-primary-700 hover:bg-primary-50 rounded-lg transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loadingPrinters ? 'animate-spin' : ''}`} />
              تحديث القائمة
            </button>
          </div>
        </div>
        <p className="mb-5 flex items-start gap-1.5 text-xs text-gray-500">
          <Info className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
          كل كمبيوتر يحفظ طابعاته، فلا يغيّر جهازٌ طابعات جهاز آخر. النوع بدون طابعة يطبع على طابعة الفواتير. طابعة الشبكة تُضاف أولاً في إعدادات ويندوز ثم تظهر هنا.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {PRINTER_TYPES.map(({ type, label, description, icon, color }) => {
            const isAssigned = !!assignments[type];
            return (
              <div
                key={type}
                className={`p-4 rounded-xl border-2 transition-all ${isAssigned ? 'border-gray-300 bg-white shadow-sm' : 'border-gray-200 bg-gray-50'}`}
              >
                <div className="flex items-start gap-3 mb-3">
                  <div className={`w-10 h-10 bg-gradient-to-br ${color} rounded-lg flex items-center justify-center text-white flex-shrink-0`}>
                    {icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-gray-900">{label}</h4>
                    <p className="text-xs text-gray-500 mt-0.5">{description}</p>
                  </div>
                  {isAssigned && (
                    <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check className="w-4 h-4 text-green-600" />
                    </div>
                  )}
                </div>
                <Select
                  value={assignments[type]}
                  onChange={(value) => handleChange(type, value)}
                  // a saved printer that is not connected now still shows by name
                  options={assignments[type] && !printers.includes(assignments[type]) ? [...printerOptions, { value: assignments[type], label: `${assignments[type]} (غير متصلة)` }] : printerOptions}
                  placeholder="— لم يتم التحديد —"
                  disabled={loadingPrinters}
                  loading={loadingPrinters}
                />
              </div>
            );
          })}
        </div>

        {!loadingPrinters && printers.length === 0 && (
          <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-sm text-amber-800 text-center">
              لم يتم العثور على طابعات. الطباعة المباشرة تعمل من برنامج SellX على الكمبيوتر: تأكد من توصيل الطابعة ثم اضغط «تحديث القائمة».
            </p>
          </div>
        )}
      </Card>

      <PrinterModeCard />
    </div>
  );
};
