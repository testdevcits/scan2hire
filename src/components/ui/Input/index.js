import React from "react";
import Input from "./InputField";
import SelectField from "../Select/SelectField";

export { default, default as InputField } from "./InputField";
export { inputSizes } from "./inputSizes";
export { inputVariants } from "./inputVariants";
export { inputShapes, resolveInputClasses } from "./inputConfig";
export { inputFields, getInputField, inferInputField } from "./inputFields";
export { validateInput } from "./inputValidation";

export const DynamicInput = Input;
export const TextInput = (props) => <Input field="text" {...props} />;

export const EmailInput = (props) => <Input field="email" {...props} />;

export const PasswordInput = (props) => <Input field="password" passwordToggle {...props} />;
export const SelectInput = SelectField;
