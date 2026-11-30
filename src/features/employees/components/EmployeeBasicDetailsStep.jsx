import Checkbox from "../../../components/ui/Checkbox";
import CalendarPicker from "../../../components/ui/CalendarPicker/CalendarPicker";
import InputField from "../../../components/ui/Input/InputField";
import CustomDropdown from "../../../components/ui/Select/CustomDropdown";

const EmployeeBasicDetailsStep = ({
  step,
  form,
  setForm,
  fieldErrors,
  handleChange,
  handleMobileBlur,
  handleSelect,
  masterOptions,
  isEditMode,
  canEditEmployeeId,
  useDefaultPassword,
  setUseDefaultPassword,
  defaultPasswordConfigured,
}) =>
  step === 1 ? (
    <>
      <div className="md:col-span-3 flex items-center gap-4 text-lg font-semibold">
        <span>Personal information</span>
        <span aria-hidden="true" className="h-0.5 flex-1 bg-gray-300 dark:bg-gray-600" />
      </div>
      <InputField
        label="First Name"
        name="firstName"
        value={form.firstName}
        onChange={handleChange}
        error={fieldErrors.firstName}
        required
      />
      <InputField
        label="Middle Name"
        name="middleName"
        value={form.middleName}
        onChange={handleChange}
      />
      <InputField
        label="Last Name"
        name="lastName"
        value={form.lastName}
        onChange={handleChange}
        error={fieldErrors.lastName}
        required
      />
      <InputField
        label="Father / Husband Name"
        name="fatherOrHusbandName"
        value={form.fatherOrHusbandName}
        onChange={handleChange}
      />
      <CustomDropdown
        label="Gender"
        value={form.gender}
        onChange={handleSelect("gender")}
        options={masterOptions.gender.length ? masterOptions.gender : ["Male", "Female", "Other"]}
      />
      <div>
        <CustomDropdown
          label="Blood Group"
          value={form.bloodGroup}
          onChange={handleSelect("bloodGroup")}
          options={
            masterOptions.bloodGroup.length
              ? masterOptions.bloodGroup
              : ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
          }
        />
      </div>
      <CalendarPicker
        label="Date of Birth / Birthday"
        mode="date"
        value={form.dob}
        error={fieldErrors.dob}
        onChange={(value) =>
          setForm((current) => ({
            ...current,
            dob: value,
            celebrateDob: current.celebrateDob === current.dob ? value : current.celebrateDob,
          }))
        }
      />
      <CalendarPicker
        label="Celebrate DOB"
        error={fieldErrors.celebrateDob}
        labelAddon={
          <label className="inline-flex items-center gap-1 text-xs font-normal">
            <input
              type="checkbox"
              checked={Boolean(form.dob && form.celebrateDob === form.dob)}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  celebrateDob: event.target.checked ? current.dob : "",
                }))
              }
            />{" "}
            Same as DOB
          </label>
        }
        mode="date"
        value={form.celebrateDob}
        onChange={(value) => setForm((current) => ({ ...current, celebrateDob: value }))}
      />
      <div className="md:col-span-3 flex items-center gap-4 pt-3 text-lg font-semibold">
        <span>Contact details</span>
        <span aria-hidden="true" className="h-0.5 flex-1 bg-gray-300 dark:bg-gray-600" />
      </div>
      <InputField
        field="email"
        label="Email"
        name="email"
        type="email"
        value={form.email}
        onChange={handleChange}
        error={fieldErrors.email}
        required
      />
      <InputField
        field="phone"
        label="Mobile"
        name="mobile"
        type="tel"
        prefix="+91"
        inputMode="numeric"
        pattern="[6-9][0-9]{9}"
        maxLength={10}
        placeholder="10-digit mobile number"
        value={form.mobile}
        onChange={handleChange}
        onBlur={handleMobileBlur}
        error={fieldErrors.mobile}
        required
      />
      <InputField
        field="phone"
        label="Alternate Mobile"
        name="altMobile"
        type="tel"
        prefix="+91"
        inputMode="numeric"
        pattern="[6-9][0-9]{9}"
        maxLength={10}
        placeholder="10-digit mobile number"
        value={form.altMobile}
        onChange={handleChange}
        onBlur={handleMobileBlur}
        error={fieldErrors.altMobile}
      />
      <InputField
        field="phone"
        label="Emergency Contact Number"
        name="emergencyNumber"
        type="tel"
        prefix="+91"
        inputMode="numeric"
        pattern="[6-9][0-9]{9}"
        maxLength={10}
        placeholder="10-digit mobile number"
        value={form.emergencyNumber}
        onChange={handleChange}
        onBlur={handleMobileBlur}
        error={fieldErrors.emergencyNumber}
      />
      <div className="md:col-span-3 flex items-center gap-4 pt-3 text-lg font-semibold">
        <span>Login and identity</span>
        <span aria-hidden="true" className="h-0.5 flex-1 bg-gray-300 dark:bg-gray-600" />
      </div>
      {isEditMode && canEditEmployeeId && (
        <>
          <InputField
            label="Employee ID"
            name="employeeId"
            value={form.employeeId || ""}
            onChange={handleChange}
            required
          />
          <InputField
            label="HR File Number"
            name="hrFileNo"
            value={form.hrFileNo || ""}
            onChange={handleChange}
            required
          />
        </>
      )}
      {!isEditMode && (
        <div className="md:col-span-3">
          <Checkbox
            label="Use temporary password"
            checked={useDefaultPassword}
            disabled={!defaultPasswordConfigured}
            onChange={(checked) => {
              setUseDefaultPassword(checked);
              setForm((current) => ({ ...current, password: "" }));
            }}
            description={
              defaultPasswordConfigured
                ? "Applies only to this new employee. You can also enter a custom password."
                : "Ask Admin to configure a default password in Settings, or enter a custom password."
            }
          />
        </div>
      )}
      {!isEditMode && !useDefaultPassword && (
        <InputField
          label="Temporary Password"
          name="password"
          type="password"
          passwordToggle
          value={form.password}
          onChange={handleChange}
          required
          autoComplete="new-password"
        />
      )}
    </>
  ) : null;

export default EmployeeBasicDetailsStep;
