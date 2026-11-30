import Checkbox from "../../../components/ui/Checkbox";
import AddressFields from "./AddressFields";

const EmployeeAddressStep = ({ step, form, setForm, addressErrors, handleNamedAddressChange }) =>
  step === 4 ? (
    <div className="md:col-span-3 space-y-5">
      <div>
        <h3 className="mb-2 font-semibold text-gray-900 dark:text-gray-100">Permanent Address</h3>
        <AddressFields
          value={form.permanentAddress}
          errors={addressErrors.permanentAddress}
          onChange={handleNamedAddressChange("permanentAddress")}
        />
      </div>
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">
            Alternate / Current Address
          </h3>
          <Checkbox
            compact
            label="Same as Permanent Address"
            checked={
              JSON.stringify(form.alternateAddress || {}) ===
              JSON.stringify(form.permanentAddress || {})
            }
            onChange={(checked) => {
              if (checked)
                setForm((current) => ({
                  ...current,
                  alternateAddress: { ...(current.permanentAddress || {}) },
                }));
            }}
          />
        </div>
        <AddressFields
          value={form.alternateAddress}
          errors={addressErrors.alternateAddress}
          onChange={handleNamedAddressChange("alternateAddress")}
        />
      </div>
    </div>
  ) : null;

export default EmployeeAddressStep;
