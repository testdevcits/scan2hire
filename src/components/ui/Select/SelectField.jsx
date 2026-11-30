import React from "react";
import { resolveInputClasses } from "../Input/inputConfig";

const SelectField = ({
  id,
  label,
  name,
  value,
  onChange,
  options = [],
  error,
  required,
  placeholder = "Select",
  showPlaceholder = true,
  size = "md",
  variant = "default",
  shape = "square",
  disabled = false,
  className = "",
  selectClassName = "",
  onBlur,
  ...props
}) => {
  const selectId = id || name;
  return (
    <div className={`flex min-w-0 flex-col ${className}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="text-sm font-medium text-gray-700 dark:text-gray-200 sm:text-base"
        >
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <select
        {...props}
        id={selectId}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={error && selectId ? `${selectId}-error` : undefined}
        className={resolveInputClasses({ variant, size, shape, error, className: selectClassName })}
      >
        {showPlaceholder && !value && <option value="">{placeholder}</option>}
        {options.map((option) => {
          const optionValue = typeof option === "string" ? option : option.value;
          const optionLabel = typeof option === "string" ? option : option.label;
          return (
            <option key={optionValue} value={optionValue}>
              {optionLabel}
            </option>
          );
        })}
      </select>
      {error && (
        <span
          id={selectId ? `${selectId}-error` : undefined}
          role="alert"
          className="mt-1 text-sm text-red-500"
        >
          {error?.message || error}
        </span>
      )}
    </div>
  );
};

export default SelectField;
