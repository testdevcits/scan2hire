/** Shared defaults for common form fields. Override any value at the call site. */
export const inputFields = {
  text: { type: "text", autoComplete: "off" },
  name: { type: "text", autoComplete: "name", maxLength: 100 },
  email: {
    type: "email",
    autoComplete: "email",
    inputMode: "email",
    placeholder: "name@example.com",
    maxLength: 254,
    validation: "email",
  },
  phone: {
    type: "tel",
    autoComplete: "tel",
    inputMode: "tel",
    placeholder: "Enter phone number",
    maxLength: 20,
    validation: "phone",
  },
  password: {
    type: "password",
    autoComplete: "current-password",
    passwordToggle: true,
    minLength: 8,
    validation: "password",
  },
  url: { type: "url", autoComplete: "url", placeholder: "https://example.com", validation: "url" },
  number: { type: "number", inputMode: "decimal" },
  integer: { type: "number", inputMode: "numeric", step: 1, validation: "integer" },
  positiveNumber: { type: "number", inputMode: "decimal", min: 0, validation: "nonNegative" },
  percentage: { type: "number", inputMode: "decimal", min: 0, max: 100, validation: "percentage" },
  date: { type: "date" },
  time: { type: "time" },
  search: { type: "search", autoComplete: "off" },
  ifsc: { type: "text", autoComplete: "off", maxLength: 11, validation: "ifsc" },
  pan: { type: "text", autoComplete: "off", maxLength: 10, validation: "pan" },
  aadhaar: {
    type: "text",
    inputMode: "numeric",
    autoComplete: "off",
    maxLength: 12,
    validation: "aadhaar",
  },
  postalCode: { type: "text", inputMode: "numeric", autoComplete: "postal-code", maxLength: 10 },
  accountNumber: {
    type: "text",
    inputMode: "numeric",
    autoComplete: "off",
    maxLength: 18,
    validation: "accountNumber",
  },
};

export const getInputField = (field) => {
  if (!field) return {};
  if (typeof field === "object") return field;
  const key = Object.keys(inputFields).find(
    (candidate) => candidate.toLowerCase() === String(field).toLowerCase()
  );
  return inputFields[key] || {};
};

const semanticFields = {
  email: "email",
  emailaddress: "email",
  loginemail: "email",
  phone: "phone",
  mobile: "phone",
  mobilenumber: "phone",
  mobileno: "phone",
  phonenumber: "phone",
  contactnumber: "phone",
  referencemobile: "phone",
  password: "password",
  currentpassword: "password",
  newpassword: "password",
  name: "name",
  fullname: "name",
  employeename: "name",
  bankholdername: "name",
  ifsc: "ifsc",
  ifsccode: "ifsc",
  bankifsccode: "ifsc",
  pan: "pan",
  pancard: "pan",
  aadhaar: "aadhaar",
  aadharnumber: "aadhaar",
  accountnumber: "accountNumber",
  bankaccountnumber: "accountNumber",
  pincode: "postalCode",
  zipcode: "postalCode",
  postalcode: "postalCode",
  latitude: "number",
  longitude: "number",
  radiusmeters: "number",
  salary: "positiveNumber",
  amount: "positiveNumber",
  cost: "positiveNumber",
  incrementamount: "positiveNumber",
  chequeamount: "positiveNumber",
};

/** Infer shared defaults for existing fields from their native type or name. */
export const inferInputField = ({ field, type, name, label } = {}) => {
  if (field) return getInputField(field);
  const nativeTypes = {
    email: "email",
    tel: "phone",
    password: "password",
    url: "url",
    date: "date",
    time: "time",
    search: "search",
  };
  if (nativeTypes[type]) {
    const defaults = getInputField(nativeTypes[type]);
    // Existing password fields include sign-in and current-password forms;
    // only opt-in `field="password"` should enforce the new-password policy.
    return type === "password"
      ? { ...defaults, minLength: undefined, validation: undefined }
      : defaults;
  }
  const keys = [name, label]
    .filter(Boolean)
    .map((value) => `${value}`.replace(/[^a-z0-9]/gi, "").toLowerCase());
  const semanticField = keys.map((key) => semanticFields[key]).find(Boolean);
  return getInputField(semanticField || (type === "number" ? "number" : "text"));
};
