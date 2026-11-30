import { FiPlus, FiTrash2 } from "react-icons/fi";
import InputField from "../../../components/ui/Input/InputField";
import CalendarPicker from "../../../components/ui/CalendarPicker/CalendarPicker";
import FileUploadField from "../../../components/ui/FormField/FileUploadField";
import {
  employmentDocumentFields,
  lastCompanyDocumentFields,
  newEmployment,
} from "../utils/employmentFields";

export default function EmploymentHistory({
  compact = false,
  onView,
  onDownload,
  uploadErrors = {},
  form,
  setForm,
  documents = false,
  onFiles,
  employeeJoiningDate = "",
  className = "md:col-span-3",
}) {
  if (form.experienceType !== "Experienced") return null;
  const companies = form.previousEmployments || [];
  const update = (index, key, value) =>
    setForm((current) => ({
      ...current,
      previousEmployments: current.previousEmployments.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item
      ),
    }));
  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center gap-3">
        <h3 className="font-semibold">
          {documents ? "Previous Company Documents" : "Previous Companies"}
        </h3>
        {!documents && (
          <button
            type="button"
            title="Add company"
            aria-label="Add company"
            className="flex h-9 w-9 items-center justify-center text-[#f84525] hover:bg-orange-50"
            onClick={() =>
              setForm((current) => ({
                ...current,
                previousEmployments: [
                  ...current.previousEmployments,
                  newEmployment(!current.previousEmployments.length),
                ],
              }))
            }
          >
            <FiPlus size={22} />
          </button>
        )}
      </div>
      <p className="text-xs text-gray-500">
        Last company: Offer Letter, Experience Letter, last 3 months Bank Statement (one PDF) OR
        Salary Slips (one combined PDF). Earlier companies: Offer Letter and Experience Letter.
      </p>
      {!companies.length && (
        <p className="text-sm text-gray-500">Add previous companies in the Employment step.</p>
      )}
      {companies.map((company, index) => (
        <section
          key={company.id || index}
          aria-labelledby={`employment-company-${company.id || index}`}
          className="space-y-3 border-b border-gray-200 py-3 dark:border-gray-700"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h4 id={`employment-company-${company.id || index}`} className="font-semibold">
              {company.companyName || `Company ${index + 1}`}{" "}
              {company.isLastCompany && (
                <span className="ml-2 text-xs text-[#f84525]">Last company</span>
              )}
            </h4>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="last-company"
                  checked={Boolean(company.isLastCompany)}
                  onChange={() =>
                    setForm((current) => ({
                      ...current,
                      previousEmployments: current.previousEmployments.map((item, itemIndex) => ({
                        ...item,
                        isLastCompany: itemIndex === index,
                      })),
                    }))
                  }
                />
                Last company
              </label>
              {!documents && (
                <button
                  type="button"
                  aria-label={`Remove company ${index + 1}`}
                  className="p-2 text-red-600"
                  onClick={() =>
                    setForm((current) => {
                      const remaining = current.previousEmployments.filter(
                        (_, itemIndex) => itemIndex !== index
                      );
                      return { ...current, previousEmployments: remaining };
                    })
                  }
                >
                  <FiTrash2 />
                </button>
              )}
            </div>
          </div>
          {documents ? (
            <div className="grid gap-3 md:grid-cols-2">
              {(company.isLastCompany ? lastCompanyDocumentFields : employmentDocumentFields).map(
                ([key, label]) => (
                  <FileUploadField
                    compact={compact}
                    uploaded={Boolean(
                      (key === "salarySlips"
                        ? company.documents?.[key]?.[0]
                        : company.documents?.[key]
                      )?.url
                    )}
                    onPreviewCurrent={
                      onView &&
                      (key === "salarySlips"
                        ? company.documents?.[key]?.[0]
                        : company.documents?.[key]
                      )?.url
                        ? () => {
                            const file =
                              key === "salarySlips"
                                ? company.documents[key][0]
                                : company.documents[key];
                            onView({
                              label: `${company.companyName} — ${label}`,
                              url: file.url,
                              type: file.resource_type || file.format,
                            });
                          }
                        : undefined
                    }
                    onDownloadCurrent={
                      onDownload &&
                      (key === "salarySlips"
                        ? company.documents?.[key]?.[0]
                        : company.documents?.[key]
                      )?.url
                        ? () => {
                            const file =
                              key === "salarySlips"
                                ? company.documents[key][0]
                                : company.documents[key];
                            onDownload(file.url, label);
                          }
                        : undefined
                    }
                    key={key}
                    error={uploadErrors[`${company.id}-${key}`]}
                    label={`${label}${key === "bankStatement" || key === "salarySlips" ? "" : " *"}`}
                    name={`${company.id}-${key}`}
                    multiple={key === "salarySlips"}
                    accept={
                      key === "salarySlips" || key === "bankStatement"
                        ? ".pdf"
                        : ".pdf,.jpg,.jpeg,.png,.webp"
                    }
                    hint={
                      key === "salarySlips"
                        ? "Upload last 3 months as one combined PDF, up to 5 MB. Required if no Bank Statement."
                        : key === "bankStatement"
                          ? "Last 3 months in one PDF, up to 5 MB. Required if no Salary Slips."
                          : "Required. JPG, PNG, WEBP or PDF, up to 5 MB."
                    }
                    fileName={
                      key === "salarySlips"
                        ? company.documents?.[key]?.map((file) => file.name).join(", ")
                        : company.documents?.[key]?.name
                    }
                    onChange={(event) => onFiles(company.id, key, event.target.files)}
                  />
                )
              )}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              <InputField
                label="Company Name"
                value={company.companyName}
                onChange={(event) => update(index, "companyName", event.target.value)}
                required
              />
              <InputField
                label="Designation"
                value={company.designation}
                onChange={(event) => update(index, "designation", event.target.value)}
                required
              />
              <CalendarPicker
                label="Joining Date"
                value={company.joiningDate}
                error={
                  employeeJoiningDate &&
                  company.joiningDate &&
                  company.joiningDate >= employeeJoiningDate
                    ? "Must be before employee joining date"
                    : ""
                }
                onChange={(value) => update(index, "joiningDate", value)}
              />
              <CalendarPicker
                label="Leaving Date"
                value={company.leavingDate}
                error={
                  company.joiningDate &&
                  company.leavingDate &&
                  company.leavingDate < company.joiningDate
                    ? "Must be after company joining date"
                    : employeeJoiningDate &&
                        company.leavingDate &&
                        company.leavingDate >= employeeJoiningDate
                      ? "Must be before employee joining date"
                      : ""
                }
                onChange={(value) => update(index, "leavingDate", value)}
              />
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
