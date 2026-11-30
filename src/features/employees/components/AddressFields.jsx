import InputField from "../../../components/ui/Input/InputField";
import CustomDropdown from "../../../components/ui/Select/CustomDropdown";
import { countryOptions, indiaStateOptions } from "../../../constants/locationOptions";

const addressFields = [
  ["street", "Address"],
  ["city", "City"],
  ["state", "State"],
  ["country", "Country"],
  ["pincode", "Pincode"],
];

const AddressFields = ({ value = {}, onChange, errors = {}, className = "" }) => (
  <div className={`grid grid-cols-1 gap-3 border-t pt-3 md:grid-cols-5 ${className}`}>
    {addressFields.map(([name, label]) =>
      name === "state" ? (
        <CustomDropdown
          key={name}
          label={label}
          value={value[name] || ""}
          onChange={(nextValue) => onChange?.({ target: { name, value: nextValue } })}
          options={indiaStateOptions}
          error={errors[name]}
          placeholder="Select state"
          portalMenu
        />
      ) : name === "country" ? (
        <CustomDropdown
          key={name}
          label={label}
          value={value[name] || "India"}
          onChange={(nextValue) => onChange?.({ target: { name, value: nextValue } })}
          options={countryOptions}
          error={errors[name]}
          showPlaceholder={false}
          portalMenu
        />
      ) : (
        <InputField
          key={name}
          label={label}
          type="text"
          name={name}
          value={value[name] || ""}
          onChange={onChange}
          error={errors[name]}
          maxLength={name === "pincode" ? 6 : 120}
          inputMode={name === "pincode" ? "numeric" : undefined}
        />
      )
    )}
  </div>
);

export default AddressFields;
