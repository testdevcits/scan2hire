import { FiPlus, FiTrash2 } from "react-icons/fi";
import InputField from "./InputField";
import CalendarPicker from "./CalendarPicker";
import FileUploadField from "./FileUploadField";
import { employmentDocumentFields, lastCompanyDocumentFields, newEmployment } from "../../utils/employmentFields";

export default function EmploymentHistory({ compact = false, onView, onDownload, uploadErrors = {}, form, setForm, documents = false, onFiles, employeeJoiningDate = "", className = "md:col-span-3", hideUploaded = true }) {
  if (!["Experienced", "Intern"].includes(form.experienceType)) return null;
  const isIntern = form.experienceType === "Intern";
  const companies = form.previousEmployments || [];
  const hasLastCompany = companies.some((company) => company.isLastCompany);
  const update = (index, key, value) => setForm((current) => ({ ...current, previousEmployments: current.previousEmployments.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item) }));
  return <div className={`space-y-4 ${className}`}>
    <div className="flex items-center gap-3"><h3 className="font-semibold">{documents ? isIntern ? "Internship Experience & Documents" : "Previous Companies & Documents" : isIntern ? "Internship Experience" : "Previous Companies"}</h3>
      <button type="button" title={isIntern ? "Add another internship" : "Add another company"} aria-label={isIntern ? "Add another internship" : "Add another company"} className="inline-flex h-9 items-center gap-1 rounded px-2 text-sm font-semibold text-[#f84525] hover:bg-orange-50" onClick={() => setForm((current) => ({ ...current, previousEmployments: [...current.previousEmployments, newEmployment(!current.previousEmployments.length)] }))}><FiPlus size={18} />{isIntern ? "Add internship" : "Add company"}</button>
    </div>
    <p className="text-xs text-gray-500">{isIntern ? "Upload an Experience Letter for each internship. Company name, designation and dates are required." : "Last company: Experience Letter, last 3 months Bank Statement (one PDF) OR Salary Slips (one combined PDF). Earlier companies: Experience Letter. Offer Letter and Relieving Letter are optional for each company."}</p>
    {!companies.length && <p className="text-sm text-gray-500">Add previous companies in the Employment step.</p>}
    {companies.map((company, index) => { const isLastCompany = Boolean(company.isLastCompany || (!hasLastCompany && index === companies.length - 1)); return <section key={company.id || index} className="space-y-3 border-b border-gray-200 py-3 dark:border-gray-700">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="font-semibold">{company.companyName || `${isIntern ? "Internship" : "Company"} ${index + 1}`} {isLastCompany && <span className="ml-2 text-xs text-[#f84525]">Last {isIntern ? "internship" : "company"}</span>}</h4>
        <div className="flex items-center gap-4"><label className="flex items-center gap-2 text-sm"><input type="radio" name="last-company" checked={Boolean(company.isLastCompany)} onChange={() => setForm((current) => ({ ...current, previousEmployments: current.previousEmployments.map((item, itemIndex) => ({ ...item, isLastCompany: itemIndex === index })) }))} />Last {isIntern ? "internship" : "company"}</label>
          <button type="button" aria-label={`Remove company ${index + 1}`} className="p-2 text-red-600" onClick={() => setForm((current) => { const remaining = current.previousEmployments.filter((_, itemIndex) => itemIndex !== index); return { ...current, previousEmployments: remaining }; })}><FiTrash2 /></button></div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <InputField label="Company Name" value={company.companyName} onChange={(event) => update(index, "companyName", event.target.value)} required />
        <InputField label="Designation" value={company.designation} onChange={(event) => update(index, "designation", event.target.value)} required />
        <CalendarPicker label="Joining Date" value={company.joiningDate} error={employeeJoiningDate && company.joiningDate && company.joiningDate >= employeeJoiningDate ? "Must be before employee joining date" : ""} onChange={(value) => update(index, "joiningDate", value)} />
        <CalendarPicker label="Leaving Date" value={company.leavingDate} error={company.joiningDate && company.leavingDate && company.leavingDate < company.joiningDate ? "Must be after company joining date" : employeeJoiningDate && company.leavingDate && company.leavingDate >= employeeJoiningDate ? "Must be before employee joining date" : ""} onChange={(value) => update(index, "leavingDate", value)} />
      </div>
      {documents ? <div className="grid gap-3 md:grid-cols-2">
        {(isIntern ? [["experienceLetter", "Experience Letter"]] : isLastCompany ? lastCompanyDocumentFields : employmentDocumentFields).map(([key, label]) => { const file = key === "salarySlips" ? company.documents?.[key]?.[0] : company.documents?.[key]; const fileUrl = file?.url || file?.dataUri; const fileType = file?.resource_type || file?.format || file?.type || (file?.dataUri?.startsWith("data:application/pdf") ? "pdf" : file?.dataUri?.startsWith("data:image/") ? "image" : undefined); return <FileUploadField onRemove={() => setForm(current => ({ ...current, previousEmployments: current.previousEmployments.map(entry => entry.id === company.id ? { ...entry, documents: { ...entry.documents, [key]: key === "salarySlips" ? [] : null } } : entry) }))} compact={compact} uploaded={hideUploaded && Boolean(file?.url)} selectedPreviewUrl={fileUrl} previewType={fileType === "pdf" || fileType === "raw" || file?.mimeType === "application/pdf" ? "pdf" : fileType === "image" || fileType?.startsWith("image/") ? "image" : undefined} onPreviewCurrent={fileUrl ? () => onView?.({ label: `${company.companyName} — ${label}`, url: fileUrl, type: fileType }) : undefined} onDownloadCurrent={fileUrl ? () => onDownload?.(fileUrl, label) : undefined} key={key} error={uploadErrors[`${company.id}-${key}`]} label={`${label}${isIntern ? " *" : key === "offerLetter" || key === "relievingLetter" || key === "bankStatement" || key === "salarySlips" ? "" : " *"}`} name={`${company.id}-${key}`} multiple={key === "salarySlips"} accept={key === "salarySlips" || key === "bankStatement" ? ".pdf" : ".pdf,.jpg,.jpeg,.png,.webp"} hint={key === "salarySlips" ? "Upload last 3 months as one combined PDF, up to 5 MB. Required if no Bank Statement." : key === "bankStatement" ? "Last 3 months in one PDF, up to 5 MB. Required if no Salary Slips." : key === "offerLetter" || key === "relievingLetter" ? "Optional. JPG, PNG, WEBP or PDF, up to 5 MB." : "Required. JPG, PNG, WEBP or PDF, up to 5 MB."} fileName={key === "salarySlips" ? company.documents?.[key]?.map((item) => item.name).join(", ") : company.documents?.[key]?.name} onChange={(event) => onFiles?.(company.id, key, event.target.files)} />; })}
      </div> : null}
    </section>; })}
  </div>;
}
