import React, { useState } from "react";
import ChartView from "./ChartView";
import { Package, BarChart3, PieChart as PieChartIcon } from "lucide-react";
import { formatNumber, formatCurrency } from "../../utils/currencyUtils";
import { PerformanceMetric } from "../../types/business";
import { CountUpNumber } from "../ui";

interface ProductPerformanceChartProps {
  data: Array<{
    product: {
      id: string;
      name: string;
      sku: string;
      category: {
        id: string;
        name: string;
      };
      stockQuantity: number;
      minStockLevel: number;
    };
    metrics: {
      revenue: number;
      unitsSold: number;
      averagePrice: number;
      turnoverRate: number;
      growthRate: number;
      profitMargin: number;
    };
  }>;
  metric: PerformanceMetric;
  sortOrder: "ASC" | "DESC";
  summary: {
    totalProducts: number;
    averageRevenue: number;
    totalRevenue: number;
    totalUnitsSold: number;
  };
  isLoading?: boolean;
}

const ProductPerformanceChart: React.FC<ProductPerformanceChartProps> = ({
  data,
  metric,
  sortOrder,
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

  const getMetricLabel = (metric: PerformanceMetric) => {
    switch (metric) {
      case PerformanceMetric.REVENUE:
        return "الإيرادات";
      case PerformanceMetric.UNITS_SOLD:
        return "الوحدات المباعة";
      case PerformanceMetric.PROFIT_MARGIN:
        return "هامش الربح";
      case PerformanceMetric.TURNOVER_RATE:
        return "معدل الدوران";
      case PerformanceMetric.GROWTH_RATE:
        return "معدل النمو";
      default:
        return "الأداء";
    }
  };

  const formatTooltipValue = (value: number) => {
    if (metric === PerformanceMetric.REVENUE) {
      return formatCurrency(value);
    }
    if (metric === PerformanceMetric.PROFIT_MARGIN || 
        metric === PerformanceMetric.TURNOVER_RATE || 
        metric === PerformanceMetric.GROWTH_RATE) {
      return `${formatNumber(value, { maximumFractionDigits: 1 })}%`;
    }
    return formatNumber(value);
  };

  const formatYAxisValue = (value: number) => {
    if (metric === PerformanceMetric.REVENUE) {
      return formatCurrency(value);
    }
    if (metric === PerformanceMetric.PROFIT_MARGIN || 
        metric === PerformanceMetric.TURNOVER_RATE || 
        metric === PerformanceMetric.GROWTH_RATE) {
      return `${formatNumber(value, { maximumFractionDigits: 1 })}%`;
    }
    return formatNumber(value);
  };

  // Prepare chart data
  const safeData = Array.isArray(data) ? data : [];
  const chartData = {
    labels: safeData.map(item => item.product.name.length > 15 
      ? item.product.name.substring(0, 15) + '...' 
      : item.product.name),
    datasets: [
      {
        label: getMetricLabel(metric),
        data: safeData.map(item => {
          switch (metric) {
            case PerformanceMetric.REVENUE:
              return item.metrics.revenue;
            case PerformanceMetric.UNITS_SOLD:
              return item.metrics.unitsSold;
            case PerformanceMetric.PROFIT_MARGIN:
              return item.metrics.profitMargin;
            case PerformanceMetric.TURNOVER_RATE:
              return item.metrics.turnoverRate;
            case PerformanceMetric.GROWTH_RATE:
              return item.metrics.growthRate;
            default:
              return item.metrics.revenue;
          }
        }),
        backgroundColor: [
          '#3b82f6',
          '#10b981',
          '#f59e0b',
          '#ef4444',
          '#8b5cf6',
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
    labels: safeData.map(item => item.product.name.length > 20 
      ? item.product.name.substring(0, 20) + '...' 
      : item.product.name),
    datasets: [
      {
        data: safeData.map(item => {
          switch (metric) {
            case PerformanceMetric.REVENUE:
              return item.metrics.revenue;
            case PerformanceMetric.UNITS_SOLD:
              return item.metrics.unitsSold;
            case PerformanceMetric.PROFIT_MARGIN:
              return item.metrics.profitMargin;
            case PerformanceMetric.TURNOVER_RATE:
              return item.metrics.turnoverRate;
            case PerformanceMetric.GROWTH_RATE:
              return item.metrics.growthRate;
            default:
              return item.metrics.revenue;
          }
        }),
        backgroundColor: [
          '#3b82f6',
          '#10b981',
          '#f59e0b',
          '#ef4444',
          '#8b5cf6',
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
          <div className="p-2 bg-green-100 rounded-lg">
            <Package className="h-6 w-6 text-green-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              أداء المنتجات - {getMetricLabel(metric)}
            </h3>
            <p className="text-sm text-gray-500">
              ترتيب حسب {sortOrder === "ASC" ? "تصاعدي" : "تنازلي"}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-4 rtl:space-x-reverse">
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <button
              onClick={() => setChartType('bar')}
              className={`flex items-center space-x-1 rtl:space-x-reverse px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                chartType === 'bar'
                  ? 'bg-green-100 text-green-700'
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
                  ? 'bg-green-100 text-green-700'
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
          <p className="text-sm text-gray-600">إجمالي المنتجات</p>
          <p className="text-2xl font-bold text-gray-900">
            <CountUpNumber value={formatNumber(summary.totalProducts)} />
          </p>
        </div>
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-600">متوسط الإيرادات</p>
          <p className="text-2xl font-bold text-gray-900">
            <CountUpNumber value={formatCurrency(summary.averageRevenue)} />
          </p>
        </div>
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-600">إجمالي الإيرادات</p>
          <p className="text-2xl font-bold text-gray-900">
            <CountUpNumber value={formatCurrency(summary.totalRevenue)} />
          </p>
        </div>
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-600">إجمالي الوحدات</p>
          <p className="text-2xl font-bold text-gray-900">
            <CountUpNumber value={formatNumber(summary.totalUnitsSold)} />
          </p>
        </div>
      </div>

      <div className="h-96 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-4">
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

export default ProductPerformanceChart;
