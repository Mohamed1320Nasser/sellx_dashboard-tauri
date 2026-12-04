import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> {
  label?: string;
  error?: string;
  helper?: string;
  options: SelectOption[];
  placeholder?: string;
  value?: string | number;
  onChange?: (value: string) => void;
  disabled?: boolean;
  loading?: boolean;
}

const Select: React.FC<SelectProps> = ({
  label,
  error,
  helper,
  options,
  placeholder,
  value,
  onChange,
  disabled = false,
  loading = false,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const dropdownRef = useRef<HTMLDivElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);

    // Find selected option
    const selectedOption = options.find(option => option.value === value);

    // Filter options based on search term
    const filteredOptions = options.filter(option =>
      option.label?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Handle click outside to close dropdown
    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
          setIsOpen(false);
          setSearchTerm("");
        }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }, []);

    // Focus search input when dropdown opens
    useEffect(() => {
      if (isOpen && searchRef.current) {
        searchRef.current.focus();
      }
    }, [isOpen]);

    const handleSelect = (optionValue: string | number) => {
      if (onChange) {
        onChange(String(optionValue));
      }
      setIsOpen(false);
      setSearchTerm("");
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(!isOpen);
      } else if (e.key === 'Escape') {
        setIsOpen(false);
        setSearchTerm("");
      }
    };

    const baseClasses = `
      w-full px-4 py-3 pr-10
      bg-white border border-gray-300 rounded-xl
      text-gray-900 text-sm font-medium
      focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
      transition-all duration-200 ease-in-out
      hover:border-gray-400 hover:shadow-sm
      ${disabled ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : 'cursor-pointer'}
      ${error ? 'border-red-500 focus:ring-red-500' : ''}
      ${isOpen ? 'ring-2 ring-primary-500 border-transparent shadow-lg' : ''}
    `;

    return (
      <div className="space-y-2">
        {label && (
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            {label}
          </label>
        )}
        
        <div className="relative" ref={dropdownRef}>
          {/* Custom Select Button */}
          <button
            type="button"
            className={baseClasses}
            onClick={() => !disabled && !loading && setIsOpen(!isOpen)}
            onKeyDown={handleKeyDown}
            disabled={disabled || loading}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
          >
            <div className="flex items-center justify-between">
              <span className={`truncate ${!selectedOption ? 'text-gray-500' : 'text-gray-900'}`}>
                {loading ? 'جاري التحميل...' : selectedOption ? selectedOption.label : placeholder || 'اختر خيار'}
              </span>
              <ChevronDown 
                className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${
                  isOpen ? 'rotate-180' : ''
                }`} 
              />
            </div>
          </button>

          {/* Dropdown Menu */}
          {isOpen && (
            <div className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-xl max-h-60 overflow-hidden">
              {/* Search Input */}
              {options.length > 3 && (
                <div className="p-3 border-b border-gray-100">
                  <input
                    ref={searchRef}
                    type="text"
                    placeholder="ابحث..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    onKeyDown={(e) => e.stopPropagation()}
                  />
                </div>
              )}

              {/* Options List */}
              <div className="max-h-48 overflow-y-auto">
                {filteredOptions.length === 0 ? (
                  <div className="px-4 py-3 text-sm text-gray-500 text-center">
                    {searchTerm ? 'لا توجد نتائج' : 'لا توجد خيارات متاحة'}
                  </div>
                ) : (
                  filteredOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={`
                        w-full px-4 py-3 text-right text-sm font-medium
                        hover:bg-primary-50 hover:text-primary-700
                        focus:outline-none focus:bg-primary-50 focus:text-primary-700
                        transition-colors duration-150
                        flex items-center justify-between
                        ${option.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                        ${option.value === value ? 'bg-primary-50 text-primary-700' : 'text-gray-900'}
                      `}
                      onClick={() => !option.disabled && handleSelect(option.value)}
                      disabled={option.disabled}
                    >
                      <span className="truncate">{option.label}</span>
                      {option.value === value && (
                        <Check className="w-4 h-4 text-primary-600 flex-shrink-0" />
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Error and Helper Messages */}
        {error && (
          <p className="text-sm text-red-600 font-medium flex items-center">
            <span className="w-1 h-1 bg-red-600 rounded-full ml-2"></span>
            {error}
          </p>
        )}
        {helper && !error && (
          <p className="text-sm text-gray-500">{helper}</p>
        )}
      </div>
    );
};

export default Select;
