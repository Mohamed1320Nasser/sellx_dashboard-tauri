import React, { forwardRef, useId } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    helper?: string;
}

/** A labelled text field: the label, error and hint are tied to the input for screen readers */
const Input = forwardRef<HTMLInputElement, InputProps>(
    ({ label, error, helper, className = '', id, ...props }, ref) => {
        const autoId = useId();
        const inputId = id ?? autoId;
        const noteId = `${inputId}-note`;
        const errorClasses = error ? 'border-red-500 focus:ring-red-500' : '';

        return (
            <div className="space-y-1">
                {label && (
                    <label htmlFor={inputId} className="block text-sm font-medium text-gray-700">
                        {label}
                    </label>
                )}
                <input
                    ref={ref}
                    id={inputId}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error || helper ? noteId : undefined}
                    className={`input-field ${errorClasses} ${className}`}
                    {...props}
                />
                {error && (
                    <p id={noteId} className="text-sm text-red-600">{error}</p>
                )}
                {helper && !error && (
                    <p id={noteId} className="text-sm text-gray-500">{helper}</p>
                )}
            </div>
        );
    }
);

Input.displayName = 'Input';

export default Input;
