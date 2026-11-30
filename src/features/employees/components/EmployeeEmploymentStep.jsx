import Checkbox from "../../../components/ui/Checkbox";
import { DynamicButton } from "../../../components/ui/Button";
import CalendarPicker from "../../../components/ui/CalendarPicker/CalendarPicker";
import FileUploadField from "../../../components/ui/FormField/FileUploadField";
import InputField from "../../../components/ui/Input/InputField";
import CustomDropdown from "../../../components/ui/Select/CustomDropdown";
import EmploymentHistory from "./EmploymentHistory";
import { qualificationHasSpecialization } from "../utils/employmentFields";
import { bondEndDateFromDuration } from "../../../utils/bondDates";
import { FiPlus, FiX } from "react-icons/fi";

const EmployeeEmploymentStep = ({
  step,
  form,
  setForm,
  handleChange,
  handleSelect,
  handleBondPeriodSelect,
  departmentOptions,
  masterOptions,
  teamLeadOptions,
  isEditMode,
  employmentDetailsComplete,
  addQualification,
  updateQualification,
  uploadErrors,
  handleQualificationMarksheet,
  handleEmploymentFiles,
}) =>
  step === 2 && (
    <>
      {step === 2 ? (
        <>
          <CustomDropdown
            label="Experience"
            value={form.experienceType}
            onChange={handleSelect("experienceType")}
            options={["Fresher", "Experienced"]}
          />
          {form.experienceType === "Experienced" ? (
            <InputField
              label="Total Experience (Years)"
              inputMode="numeric"
              maxLength={2}
              value={form.totalExperienceYears}
              onChange={(event) => {
                const value = event.target.value;
                if (/^\d{0,2}$/.test(value) && (value === "" || Number(value) <= 20))
                  handleChange({ target: { name: "totalExperienceYears", value } });
              }}
              name="totalExperienceYears"
            />
          ) : null}
          <CalendarPicker
            label="Joining Date"
            mode="date"
            value={form.dateOfJoining}
            onChange={(value) =>
              setForm((current) => ({
                ...current,
                dateOfJoining: value,
                ...(current.bondPeriodDuration
                  ? { bondEndDate: bondEndDateFromDuration(value, current.bondPeriodDuration) }
                  : {}),
              }))
            }
          />
          <CustomDropdown
            label="Department"
            value={form.department}
            onChange={handleSelect("department")}
            options={departmentOptions}
            searchable
            portalMenu
          />
          <CustomDropdown
            label="Designation"
            value={form.designation}
            onChange={handleSelect("designation")}
            options={masterOptions.designation
              .filter((item) => !item.department || item.department === form.department)
              .map((item) => item.name || item)}
            searchable
            portalMenu
          />
          <CustomDropdown
            label="Employee Type"
            value={form.employeeType}
            onChange={handleSelect("employeeType")}
            options={
              masterOptions.employeeType.length
                ? masterOptions.employeeType
                : ["Permanent", "Probation", "Intern"]
            }
          />
          <CustomDropdown
            label="Probation Period"
            value={form.trainingPeriod}
            onChange={handleSelect("trainingPeriod")}
            options={
              masterOptions.trainingPeriod.length
                ? masterOptions.trainingPeriod
                : ["1 Month", "3 Months", "6 Months"]
            }
          />
          {isEditMode && (
            <div className="md:col-span-3 grid grid-cols-1 items-end gap-4 md:grid-cols-3">
              <CustomDropdown
                label="Attendance Mode"
                value={form.attendanceMode}
                onChange={handleSelect("attendanceMode")}
                options={[
                  { value: "office", label: "Office" },
                  { value: "work_from_home", label: "Work From Home" },
                ]}
              />
              <CustomDropdown
                label="Reporting Manager"
                value={form.teamLead}
                placeholder="No Reporting Manager"
                searchable
                portalMenu
                onChange={(value) => {
                  const selectedManager = teamLeadOptions.find((item) => item._id === value);
                  setForm((current) => ({
                    ...current,
                    teamLead: value,
                    reportingManager: selectedManager
                      ? selectedManager.employeeId || selectedManager.name
                      : "",
                  }));
                }}
                options={teamLeadOptions.map((manager) => ({
                  value: manager._id,
                  label:
                    manager.role === "HR"
                      ? `${manager.name} — HR`
                      : `${manager.employeeId || "-"} - ${manager.name}`,
                }))}
              />
              <InputField
                label="Salary"
                name="salary"
                value={form.salary}
                onChange={handleChange}
              />
              <CalendarPicker
                label="Resignation Date"
                mode="date"
                value={form.resignationDate}
                onChange={(value) => setForm((current) => ({ ...current, resignationDate: value }))}
              />
              <CalendarPicker
                label="Leaving Date"
                mode="date"
                value={form.leavingDate}
                onChange={(value) => setForm((current) => ({ ...current, leavingDate: value }))}
              />
              <label className="flex h-[42px] items-center gap-2 rounded-md border border-gray-200 px-3 text-sm text-gray-700 dark:border-gray-700 dark:text-gray-200">
                <input
                  type="checkbox"
                  checked={Boolean(form.salaryOnHold)}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, salaryOnHold: event.target.checked }))
                  }
                />{" "}
                Salary on hold
              </label>
              <CalendarPicker
                label="Bond End Date"
                mode="date"
                value={form.bondEndDate}
                disabled={Boolean(form.bondPeriodDuration)}
                onChange={(value) => setForm((current) => ({ ...current, bondEndDate: value }))}
              />
              <CustomDropdown
                label="Bond Period Duration"
                value={form.bondPeriodDuration}
                onChange={handleBondPeriodSelect}
                options={
                  masterOptions.bondPeriod.length
                    ? masterOptions.bondPeriod
                    : ["15 Days", "1 Month", "2 Months", "3 Months", "6 Months"]
                }
                searchable
                portalMenu
              />
            </div>
          )}
          {!isEditMode && (
            <div className="md:col-span-3 grid grid-cols-1 items-end gap-4 md:grid-cols-3">
              <CustomDropdown
                label="Attendance Mode"
                value={form.attendanceMode}
                onChange={handleSelect("attendanceMode")}
                options={[
                  { value: "office", label: "Office" },
                  { value: "work_from_home", label: "Work From Home" },
                ]}
              />
              <CustomDropdown
                label="Reporting Manager"
                value={form.teamLead}
                placeholder="No Reporting Manager"
                searchable
                portalMenu
                onChange={(value) => {
                  const selectedTeamLead = teamLeadOptions.find((item) => item._id === value);
                  setForm((current) => ({
                    ...current,
                    teamLead: value,
                    reportingManager: selectedTeamLead
                      ? selectedTeamLead.employeeId || selectedTeamLead.name
                      : "",
                  }));
                }}
                options={teamLeadOptions.map((teamLead) => ({
                  value: teamLead._id,
                  label:
                    teamLead.role === "HR"
                      ? `${teamLead.name} — HR`
                      : `${teamLead.employeeId || "-"} - ${teamLead.name}`,
                }))}
              />
              <InputField
                label="Current Salary"
                name="salary"
                value={form.salary}
                onChange={(event) => {
                  const value = event.target.value;
                  if (/^\d*$/.test(value) && (value === "" || Number(value) > 0))
                    handleChange(event);
                }}
                inputMode="numeric"
              />
              <label
                className={`flex h-[42px] items-center gap-2 rounded-md border border-gray-200 px-3 text-sm text-gray-700 ${!employmentDetailsComplete ? "cursor-not-allowed opacity-70" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={Boolean(form.salaryOnHold)}
                  disabled={!employmentDetailsComplete}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, salaryOnHold: event.target.checked }))
                  }
                />{" "}
                Salary on hold
              </label>
              <CustomDropdown
                label="Bond Period Duration"
                value={form.bondPeriodDuration}
                onChange={handleBondPeriodSelect}
                options={
                  masterOptions.bondPeriod.length
                    ? masterOptions.bondPeriod
                    : ["15 Days", "1 Month", "2 Months", "3 Months", "6 Months"]
                }
                searchable
                portalMenu
              />
            </div>
          )}
          <Checkbox
            label="Bond Document Cheque"
            description="Select if a cheque is being provided for the bond."
            compact
            className="md:col-span-3 min-h-11 rounded-md border border-gray-200 px-3 py-2 dark:border-gray-700"
            checked={Boolean(form.bondDocumentCheque)}
            onChange={(checked) =>
              setForm((current) => ({
                ...current,
                bondDocumentCheque: checked,
                ...(!checked
                  ? {
                      chequeNumber: "",
                      chequeAccountNumber: "",
                      chequeAmount: "",
                      chequeDate: "",
                    }
                  : {}),
              }))
            }
          />
          {form.bondDocumentCheque && (
            <div className="md:col-span-3 grid grid-cols-1 items-start gap-4 md:grid-cols-3">
              <InputField
                label="Cheque Number"
                name="chequeNumber"
                value={form.chequeNumber}
                onChange={handleChange}
              />
              <InputField
                label="Cheque Account Number"
                name="chequeAccountNumber"
                value={form.chequeAccountNumber}
                onChange={handleChange}
              />
              <InputField
                label="Cheque Amount"
                name="chequeAmount"
                value={form.chequeAmount}
                onChange={handleChange}
              />
              <CalendarPicker
                label="Cheque Date"
                mode="date"
                value={form.chequeDate}
                onChange={(value) => setForm((current) => ({ ...current, chequeDate: value }))}
              />
            </div>
          )}
        </>
      ) : null}
      {step === 2 ? (
        <div className="md:col-span-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold">Qualification Details</h3>
            <DynamicButton
              variant="unstyled"
              size="none"
              shape="none"
              type="button"
              onClick={addQualification}
              aria-label="Add qualification"
              title="Add qualification"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fff1ed] text-[#f84525] transition hover:bg-[#ffe1d8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f84525]"
            >
              <FiPlus size={21} aria-hidden="true" />
            </DynamicButton>
          </div>
          {form.qualifications.map((item, index) => (
            <div key={index} className="rounded-lg border p-3">
              <div className="mb-2 flex justify-end">
                <DynamicButton
                  variant="unstyled"
                  size="none"
                  shape="none"
                  type="button"
                  className="text-xs font-semibold text-red-600"
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      qualifications: current.qualifications.filter(
                        (_, itemIndex) => itemIndex !== index
                      ),
                    }))
                  }
                >
                  Remove
                </DynamicButton>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <CustomDropdown
                  label="Qualification"
                  value={item.level}
                  onChange={(value) => updateQualification(index, "level", value)}
                  options={masterOptions.qualification}
                  placeholder="Select qualification"
                />
                <InputField
                  hidden={!qualificationHasSpecialization(item.level)}
                  label="Course / Specialization"
                  value={item.course}
                  onChange={(e) => updateQualification(index, "course", e.target.value)}
                />
                <InputField
                  label="Institute / University"
                  value={item.institute}
                  onChange={(e) => updateQualification(index, "institute", e.target.value)}
                />
                <CalendarPicker
                  label="Passing Year"
                  mode="year"
                  value={item.passingYear}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      qualifications: current.qualifications.map((entry, itemIndex) =>
                        itemIndex === index ? { ...entry, passingYear: value } : entry
                      ),
                    }))
                  }
                />
                <div className="md:col-span-2">
                  <FileUploadField
                    label={`${item.level || "Qualification"} Marksheet`}
                    error={uploadErrors[`qualification-marksheet-${index}`]}
                    name={`qualification-marksheet-${index}`}
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    disabled={!item.level}
                    hint="Select qualification first. JPG, PNG, WEBP or PDF, up to 5 MB."
                    fileName={item.documents?.marksheet?.name}
                    onChange={(event) =>
                      handleQualificationMarksheet(index, event.target.files?.[0])
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}
      {step === 2 && (
        <div className="md:col-span-3 space-y-4">
          <section className="border-t border-gray-200 pt-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Future salary increments</h3>
                <p className="mt-1 text-xs text-gray-500">
                  Add planned increments. Each amount is added to the previous planned salary.
                </p>
              </div>
              <DynamicButton
                variant="unstyled"
                size="none"
                shape="none"
                type="button"
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    initialSalaryReviews: [
                      ...(current.initialSalaryReviews || []),
                      {
                        _clientId: crypto.randomUUID(),
                        effectiveDate: "",
                        incrementAmount: "",
                        nextIncrementDate: "",
                        reason: "",
                      },
                    ],
                  }))
                }
                aria-label="Add scheduled salary increment"
                title="Add scheduled salary increment"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fff1ed] text-[#f84525] transition hover:bg-[#ffe1d8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f84525]"
              >
                <FiPlus size={21} aria-hidden="true" />
              </DynamicButton>
            </div>
            {(form.initialSalaryReviews || []).map((review, index) => (
              <div
                key={review._id || review._clientId || index}
                className="mt-3 rounded-lg border border-gray-200 bg-white p-4"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-gray-800">
                    Scheduled increment {index + 1}
                    {review._id ? " · saved" : ""}
                  </h4>
                  {!review._id && (
                    <DynamicButton
                      variant="unstyled"
                      size="none"
                      shape="none"
                      type="button"
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          initialSalaryReviews: current.initialSalaryReviews.filter(
                            (_, itemIndex) => itemIndex !== index
                          ),
                        }))
                      }
                      aria-label={`Remove scheduled increment ${index + 1}`}
                      className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      <FiX size={15} /> Remove
                    </DynamicButton>
                  )}
                </div>
                <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
                  <InputField
                    field="number"
                    label="Increment Amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={review.incrementAmount}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        initialSalaryReviews: current.initialSalaryReviews.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, incrementAmount: event.target.value }
                            : item
                        ),
                      }))
                    }
                  />
                  <CalendarPicker
                    label="Next Review Date"
                    mode="date"
                    value={review.nextIncrementDate}
                    onChange={(value) =>
                      setForm((current) => ({
                        ...current,
                        initialSalaryReviews: current.initialSalaryReviews.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, nextIncrementDate: value } : item
                        ),
                      }))
                    }
                  />
                  <label className="block text-sm font-medium text-gray-700 md:col-span-3">
                    Review remarks
                    <textarea
                      maxLength={1000}
                      value={review.reason}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          initialSalaryReviews: current.initialSalaryReviews.map(
                            (item, itemIndex) =>
                              itemIndex === index ? { ...item, reason: event.target.value } : item
                          ),
                        }))
                      }
                      className="mt-1 min-h-20 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-[#f84525] focus:outline-none focus:ring-1 focus:ring-[#f84525]"
                    />
                  </label>
                </div>
              </div>
            ))}
          </section>
        </div>
      )}
      {step === 2 ? (
        <EmploymentHistory
          uploadErrors={uploadErrors}
          form={form}
          setForm={setForm}
          employeeJoiningDate={form.dateOfJoining}
        />
      ) : null}
    </>
  );

export default EmployeeEmploymentStep;
