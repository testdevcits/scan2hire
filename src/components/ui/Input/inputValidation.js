const validators = {
  email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || "Enter a valid email address.",
  phone: (value) => /^[+()\d.\-\s]{7,20}$/.test(value) || "Enter a valid phone number.",
  password: (value) => value.length >= 8 || "Use at least 8 characters.",

  url: (value) => {
    try {
      const parsed = new URL(value);
      return Boolean(parsed.hostname) || "Enter a valid URL.";
    } catch {
      return "Enter a valid URL.";
    }
  },
  integer: (value) => Number.isInteger(Number(value)) || "Enter a whole number.",
  nonNegative: (value) => Number(value) >= 0 || "Enter a number greater than or equal to 0.",
  percentage: (value) =>
    (Number(value) >= 0 && Number(value) <= 100) || "Enter a value from 0 to 100.",
  ifsc: (value) => /^[A-Z]{4}0[A-Z0-9]{6}$/i.test(value) || "Enter a valid IFSC code.",
  pan: (value) => /^[A-Z]{5}\d{4}[A-Z]$/i.test(value) || "Enter a valid PAN number.",
  aadhaar: (value) => /^\d{12}$/.test(value) || "Enter a valid 12-digit Aadhaar number.",
  accountNumber: (value) =>
    /^\d{6,18}$/.test(value) || "Enter a valid account number (6–18 digits).",
};

/** Return an error string, or an empty string when the value is valid. */
export const validateInput = (value, rules = {}, label = "This field") => {
  const current = value == null ? "" : String(value);
  if (rules.required && !current.trim()) return rules.requiredMessage || `${label} is required.`;
  if (!current) return "";
  if (rules.type === "number" && !Number.isFinite(Number(current))) {
    return `${label} must be a valid number.`;
  }
  if (rules.type === "number" && rules.min != null && Number(current) < Number(rules.min)) {
    return `${label} must be at least ${rules.min}.`;
  }
  if (rules.type === "number" && rules.max != null && Number(current) > Number(rules.max)) {
    return `${label} must be no more than ${rules.max}.`;
  }
  if (rules.minLength != null && current.length < rules.minLength) {
    return rules.minLengthMessage || `${label} must be at least ${rules.minLength} characters.`;
  }
  if (rules.maxLength != null && current.length > rules.maxLength) {
    return rules.maxLengthMessage || `${label} must be ${rules.maxLength} characters or fewer.`;
  }
  if (rules.pattern && !new RegExp(rules.pattern).test(current)) {
    return rules.patternMessage || `${label} has an invalid format.`;
  }
  const validator =
    typeof rules.validate === "function" ? rules.validate : validators[rules.validate];
  if (validator) {
    const result = validator(current);
    if (result !== true) return typeof result === "string" ? result : `${label} is invalid.`;
  }
  return "";
};
