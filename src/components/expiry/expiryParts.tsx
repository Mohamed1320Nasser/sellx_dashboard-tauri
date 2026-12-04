import React from 'react';
import type { BatchStatus } from '../../services/batchService';
import { daysLeftLabel } from './expiryLabels';

const TONE: Record<BatchStatus, string> = {
  expired: 'bg-red-50 text-red-700 ring-red-200',
  soon: 'bg-amber-50 text-amber-800 ring-amber-200',
  ok: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  undated: 'bg-gray-100 text-gray-600 ring-gray-200',
};

/** a batch's state as a small colored pill */
export const ExpiryPill: React.FC<{ status: BatchStatus; daysLeft: number | null }> = ({ status, daysLeft }) => (
  <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${TONE[status]}`}>
    {daysLeftLabel(daysLeft)}
  </span>
);
