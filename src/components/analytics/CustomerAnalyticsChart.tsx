import React, { useState } from "react";
import ChartView from "./ChartView";
import { Users, BarChart3, PieChart as PieChartIcon } from "lucide-react";
import { formatNumber, formatCurrency } from "../../utils/currencyUtils";
import { CustomerMetric } from "../../types/business";
import { CountUpNumber } from "../ui";

interface CustomerAnalyticsChartProps {
  data: Array<{
    customer: {
      id: number;
      name: string;
      email: string;
      phone: string;
    };
    metrics: {
      totalSpent: number;
      orderCount: number;
      averageOrderValue: number;
      lastPurchase: string | null;
      purchaseFrequency: number;
      totalUnits: number;
    };
  }>;
  metric: CustomerMetric;
  summary: {
    totalCustomers: number;
    averageTotalSpent: number;
    totalRevenue: number;
    averageOrderValue: number;
  };
  isLoading?: boolean;
}

const CustomerAnalyticsChart: React.FC<CustomerAnalyticsChartProps> = ({
  data,
  metric,
  summary,
  isLoading = false,
}) => {
  const [chartType, setChartType] = useState<'bar' | 'doughnut'>('bar');

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  const getMetricLabel = (metric: CustomerMetric) => {
    switch (metric) {
      case CustomerMetric.TOTAL_SPENT:
        return "إجمالي الإنفاق";
      case CustomerMetric.ORDER_COUNT:
        return "عدد الطلبات";
      case CustomerMetric.AVERAGE_ORDER_VALUE:
        return "متوسط قيمة الطلب";
      case CustomerMetric.LAST_PURCHASE:
        return "آخر شراء";
      case CustomerMetric.PURCHASE_FREQUENCY:
        return "تكرار الشراء";
      default:
        return "الإنفاق";
    }
  };

  const formatTooltipValue = (value: number) => {
    if (metric === CustomerMetric.TOTAL_SPENT || metric === CustomerMetric.AVERAGE_ORDER_VALUE) {
      return formatCurrency(value);
    }
    return formatNumber(value);
  };

  const formatYAxisValue = (value: number) => {
    if (metric === CustomerMetric.TOTAL_SPENT || metric === CustomerMetric.AVERAGE_ORDER_VALUE) {
      return formatCurrency(value);
    }
    return formatNumber(value);
  };

  // Prepare chart data
  const safeData = Array.isArray(data) ? data : [];
  const chartData = {
    labels: safeData.map(item => item.customer.name.length > 15 
      ? item.customer.name.substring(0, 15) + '...' 
      : item.customer.name),
    datasets: [
      {
        label: getMetricLabel(metric),
        data: safeData.map(item => {
          switch (metric) {
            case CustomerMetric.TOTAL_SPENT:
              return item.metrics.totalSpent;
            case CustomerMetric.ORDER_COUNT:
              return item.metrics.orderCount;
            case CustomerMetric.AVERAGE_ORDER_VALUE:
              return item.metrics.averageOrderValue;
            case CustomerMetric.PURCHASE_FREQUENCY:
              return item.metrics.purchaseFrequency;
            default:
              return item.metrics.totalSpent;
          }
        }),
        backgroundColor: [
          '#8b5cf6',
          '#10b981',
          '#f59e0b',
          '#ef4444',
          '#3b82f6',
          '#06b6d4',
          '#84cc16',
          '#f97316',
          '#ec4899',
          '#6366f1',
        ],
        borderColor: '#ffffff',
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      },
    ],
  };

  // Doughnut chart data
  const doughnutData = {
    labels: safeData.map(item => item.customer.name.length > 20 
      ? item.customer.name.substring(0, 20) + '...' 
      : item.customer.name),
    datasets: [
      {
        data: safeData.map(item => {
          switch (metric) {
            case CustomerMetric.TOTAL_SPENT:
              return item.metrics.totalSpent;
            case CustomerMetric.ORDER_COUNT:
              return item.metrics.orderCount;
            case CustomerMetric.AVERAGE_ORDER_VALUE:
              return item.metrics.averageOrderValue;
            case CustomerMetric.PURCHASE_FREQUENCY:
              return item.metrics.purchaseFrequency;
            default:
              return item.metrics.totalSpent;
          }
        }),
        backgroundColor: [
          '#8b5cf6',
          '#10b981',
          '#f59e0b',
          '#ef4444',
          '#3b82f6',
          '#06b6d4',
          '#84cc16',
          '#f97316',
          '#ec4899',
          '#6366f1',
        ],
        borderColor: '#ffffff',
        borderWidth: 2,
        hoverBorderWidth: 3,
      },
    ],
  };



  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <div className="p-2 bg-purple-100 rounded-lg">
            <Users className="h-6 w-6 text-purple-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              تحليل العملاء - {getMetricLabel(metric)}
            </h3>
            <p className="text-sm text-gray-500">
              تحليل أداء العملاء والإنفاق
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-4 rtl:space-x-reverse">
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <button
              onClick={() => setChartType('bar')}
              className={`flex items-center space-x-1 rtl:space-x-reverse px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                chartType === 'bar'
                  ? 'bg-purple-100 text-purple-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span>أعمدة</span>
            </button>
            <button
              onClick={() => setChartType('doughnut')}
              className={`flex items-center space-x-1 rtl:space-x-reverse px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                chartType === 'doughnut'
                  ? 'bg-purple-100 text-purple-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <PieChartIcon className="h-4 w-4" />
              <span>دائري</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-600">إجمالي العملاء</p>
          <p className="text-2xl font-bold text-gray-900">
            <CountUpNumber value={formatNumber(summary.totalCustomers)} />
          </p>
        </div>
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-600">متوسط الإنفاق</p>
          <p className="text-2xl font-bold text-gray-900">
            <CountUpNumber value={formatCurrency(summary.averageTotalSpent)} />
          </p>
        </div>
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-600">إجمالي الإيرادات</p>
          <p className="text-2xl font-bold text-gray-900">
            <CountUpNumber value={formatCurrency(summary.totalRevenue)} />
          </p>
        </div>
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-600">متوسط قيمة الطلب</p>
          <p className="text-2xl font-bold text-gray-900">
            <CountUpNumber value={formatCurrency(summary.averageOrderValue)} />
          </p>
        </div>
      </div>

      <div className="h-96 bg-gradient-to-br from-purple-50 to-violet-50 rounded-lg p-4">
        {chartType === 'bar' && (
          <ChartView type="bar" data={chartData} format={formatTooltipValue} axisFormat={formatYAxisValue} />
        )}
        {chartType === 'doughnut' && (
          <ChartView type="doughnut" data={doughnutData} format={formatTooltipValue} />
        )}
      </div>
    </div>
  );
};

export default CustomerAnalyticsChart;