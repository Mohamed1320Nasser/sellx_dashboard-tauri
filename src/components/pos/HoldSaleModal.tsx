import React from "react";
import { Button, Input, Modal } from "../ui";
import { formatCurrency } from "../../utils/currencyUtils";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  itemCount: number;
  total: number;
  label: string;
  onLabel: (v: string) => void;
  holding: boolean;
  onHold: () => void;
}

/** Hold the cart with an optional name, so it's easy to find and finish later (from any device) */
const HoldSaleModal: React.FC<Props> = ({ isOpen, onClose, itemCount, total, label, onLabel, holding, onHold }) => (
  <Modal isOpen={isOpen} onClose={onClose} title="تعليق الفاتورة" size="sm">
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!holding) onHold();
      }}
    >
      <p className="text-sm text-gray-600">
        {itemCount} صنف — {formatCurrency(total)}. تُحفظ السلة ويمكن إكمالها من أي جهاز في المحل.
      </p>
      <Input autoFocus placeholder="اسم أو ملاحظة (اختياري) — مثال: أحمد، البدلة الزرقاء" value={label} maxLength={100} onChange={(e) => onLabel(e.target.value)} />
      <div className="flex gap-2">
        <Button type="submit" disabled={holding} className="flex-1">
          {holding ? "جاري التعليق..." : "تعليق"}
        </Button>
        <Button type="button" variant="outline" onClick={onClose}>
          إلغاء
        </Button>
      </div>
    </form>
  </Modal>
);

export default HoldSaleModal;
