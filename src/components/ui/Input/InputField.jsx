import React, { useState } from "react";
import InputFieldUI from "./InputFieldUI";
import { inferInputField } from "./inputFields";
import { validateInput } from "./inputValidation";

/**
 * Shared input controller. `field="email"` (or phone, password, name, etc.)
 * applies project defaults; callers can override every default with normal props.
 */
const InputField = ({ field, ...props }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState("");
  const [touched, setTouched] = useState(false);
  const defaults = inferInputField({
    field,
    type: props.type,
    name: props.name,
    label: props.label,
  });
  const merged = { ...defaults, ...props };
  const {
    value,
    onChange,
    onBlur,
    error,
    required,
    type,
    min,
    max,
    label,
    minLength,
    maxLength,
    pattern,
    validate,
    ...uiProps
  } = merged;
  const validationType = validate !== undefined ? validate : defaults.validation;
  const rules = {
    required,
    type,
    min,
    max,
    minLength,
    maxLength,
    pattern,
    validate: validationType,
  };
  const validateCurrent = (nextValue) => validateInput(nextValue, rules, label || "This field");

  const handleChange = (event) => {
    onChange?.(event);
    if (touched && !error) setLocalError(validateCurrent(event.target.value));
  };
  const handleBlur = (event) => {
    onBlur?.(event);
    setTouched(true);
    setLocalError(validateCurrent(event.target.value));
  };

  return (
    <InputFieldUI
      {...uiProps}
      label={label}
      value={value}
      onChange={handleChange}
      onBlur={handleBlur}
      required={required}
      type={type}
      min={min}
      max={max}
      minLength={minLength}
      maxLength={maxLength}
      pattern={pattern}
      error={error || localError}
      showPassword={showPassword}
      onTogglePassword={() => setShowPassword((visible) => !visible)}
    />
  );
};

export default InputField;
