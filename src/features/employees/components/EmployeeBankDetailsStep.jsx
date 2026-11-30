import InputField from "../../../components/ui/Input/InputField";

const EmployeeBankDetailsStep = ({ step, form, handleChange }) =>
  step === 3 ? (
    <>
      <InputField
        label="Bank Holder Name"
        name="bankHolderName"
        value={form.bankHolderName}
        onChange={handleChange}
        maxLength={100}
      />
      <InputField
        label="Bank Name"
        name="bankName"
        value={form.bankName}
        onChange={handleChange}
        maxLength={100}
      />
      <InputField
        label="Bank Account Number"
        name="bankAccountNumber"
        value={form.bankAccountNumber}
        onChange={handleChange}
        inputMode="numeric"
        maxLength={18}
      />
      <InputField
        label="Bank IFSC Code"
        name="bankIfscCode"
        value={form.bankIfscCode}
        onChange={handleChange}
        maxLength={11}
      />
    </>
  ) : null;

export default EmployeeBankDetailsStep;
