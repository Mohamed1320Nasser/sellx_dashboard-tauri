import React, { useEffect, useRef, useState } from 'react';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { usePrinterConfigStore } from '../../stores/printerConfigStore';
import { useSessionAuthStore } from '../../stores/sessionAuthStore';
import { TabPanel, TabContent } from '../../components/ui';
import { AssignmentTab } from '../../components/printer/AssignmentTab';
import { ReceiptsTab } from '../../components/printer/ReceiptsTab';
import { UsbTab } from '../../components/printer/UsbTab';
import { TestTab } from '../../components/printer/TestTab';
import { Printer, Save, RotateCcw, AlertCircle, Receipt, TestTube, Settings2, Usb } from 'lucide-react';
import toast from 'react-hot-toast';
import { isTauri } from '../../services/tauriBridge';

/** The saved settings as text, to tell when the page has unsaved edits */
const snapshot = (st: object) =>
  JSON.stringify(Object.entries(st).filter(([k, v]) => typeof v !== 'function' && k !== 'isLoading' && k !== 'error'));

export default function PrinterSettings() {
  const config = usePrinterConfigStore();
  const { company } = useSessionAuthStore();
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState('assignment');

  // What was last loaded or saved: edits differ from it until "حفظ الإعدادات"
  const savedRef = useRef<string | null>(null);
  const dirty = savedRef.current !== null && snapshot(config) !== savedRef.current;
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;

  useEffect(() => {
    const companyId = company?.companyId;
    if (!companyId) return;
    savedRef.current = null;
    usePrinterConfigStore
      .getState()
      .loadConfig(companyId)
      .then(() => {
        savedRef.current = snapshot(usePrinterConfigStore.getState());
        setSaveSuccess(false); // re-render with the fresh snapshot
      });
    // Leaving without saving: printing goes back to the saved settings (unsaved edits never print)
    return () => {
      if (dirtyRef.current) {
        usePrinterConfigStore.getState().loadConfig(companyId);
        toast('لم تُحفظ تعديلات إعدادات الطباعة', { icon: 'ℹ️', id: 'printer-unsaved' });
      }
    };
  }, [company?.companyId]);

  const handleSave = async () => {
    if (!company?.companyId) {
      toast.error('لم يتم العثور على معرف الشركة');
      return;
    }

    setIsSaving(true);
    setSaveSuccess(false);
    try {
      await config.saveConfig(company.companyId);
      savedRef.current = snapshot(usePrinterConfigStore.getState());
      setSaveSuccess(true);
      toast.success('✓ تم حفظ الإعدادات بنجاح');
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error: any) {
      console.error('Failed to save:', error);
      toast.error(error.message || 'فشل حفظ الإعدادات', { duration: 6000 });
    } finally {
      setIsSaving(false);
    }
  };

  const [confirmReset, setConfirmReset] = useState(false);
  const handleReset = () => setConfirmReset(true);
  const doReset = () => {
    config.resetToDefaults();
    setConfirmReset(false);
    toast.success('تم استعادة الإعدادات الافتراضية');
  };

  const tabs = [
    {
      id: 'assignment',
      label: 'الطابعات',
      icon: Settings2,
    },
    {
      id: 'usb',
      label: 'USB المباشر',
      icon: Usb,
    },
    {
      id: 'receipts',
      label: 'الفواتير',
      icon: Receipt,
    },
    {
      id: 'test',
      label: 'اختبار الطباعة',
      icon: TestTube,
    },
  ];
  // USB is desktop only: the browser prints through its own dialog
  const shownTabs = isTauri ? tabs : tabs.filter(t => t.id !== 'usb');

  return (
    <>
      <div className="min-h-screen bg-gray-50" dir="rtl">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-600 rounded-lg flex items-center justify-center">
                <Printer className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">إعدادات الطابعة</h1>
                <p className="text-sm text-gray-600">
                  الطابعات وعرض الورق لهذا الجهاز، ونص الفاتورة والملصقات لكل أجهزة المحل
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3">
              {dirty && (
                <span className="flex items-center gap-1.5 text-sm text-amber-700">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  تغييرات غير محفوظة
                </span>
              )}
              <button
                onClick={handleReset}
                className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 sm:px-4"
              >
                <RotateCcw className="w-4 h-4" />
                استعادة الافتراضي
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className={`
                  flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-white transition-all sm:px-6
                  ${isSaving
                    ? 'bg-gray-400 cursor-not-allowed'
                    : saveSuccess
                    ? 'bg-primary-700'
                    : 'bg-primary-600 hover:bg-primary-700'
                  }
                `}
              >
                <Save className="w-4 h-4" />
                {isSaving ? 'جاري الحفظ...' : saveSuccess ? '✓ تم الحفظ' : 'حفظ الإعدادات'}
              </button>
            </div>
          </div>
        </div>

        {/* Error Display */}
        {config.error && (
          <div className="mx-6 mt-4">
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-red-800 font-medium">خطأ</p>
                <p className="text-red-600 text-sm">{config.error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <TabPanel
          tabs={shownTabs}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        >
          <TabContent id="assignment" activeTab={activeTab}>
            <AssignmentTab />
          </TabContent>

          <TabContent id="usb" activeTab={activeTab}>
            <UsbTab />
          </TabContent>

          <TabContent id="receipts" activeTab={activeTab}>
            <ReceiptsTab />
          </TabContent>

          <TabContent id="test" activeTab={activeTab}>
            <TestTab />
          </TabContent>
        </TabPanel>
      </div>
      <ConfirmDialog
        isOpen={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={doReset}
        type="warning"
        title="استعادة الإعدادات الافتراضية"
        message="تعود كل إعدادات الطباعة للوضع الافتراضي (ومنها اختيار الطابعات). لن يُحفظ ذلك حتى تضغط «حفظ الإعدادات»."
        confirmText="استعادة"
      />
    </>
  );
}
