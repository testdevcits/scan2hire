import EmploymentHistory from "./EmploymentHistory";
import FileUploadField from "../../../components/ui/FormField/FileUploadField";
import { employeeCreateDocumentFields } from "../../documents/utils/employeeDocumentFields";

const EmployeeDocumentsStep = ({
  step,
  form,
  setForm,
  uploadErrors,
  handleEmploymentFiles,
  handlePhoto,
  handleProof,
}) =>
  step === 5 ? (
    <>
      <EmploymentHistory
        uploadErrors={uploadErrors}
        form={form}
        setForm={setForm}
        documents
        onFiles={handleEmploymentFiles}
      />
      <div className="md:col-span-3">
        <FileUploadField
          label="Employee Photo"
          error={uploadErrors["employee-photo"]}
          name="employee-photo"
          accept=".jpg,.jpeg,.png,.webp"
          hint="White-background JPG, PNG or WEBP · up to 5 MB"
          onChange={(event) => handlePhoto(event.target.files?.[0])}
          fileName={form.photo?.name}
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {employeeCreateDocumentFields.map(([key, label]) => (
            <FileUploadField
              key={key}
              error={uploadErrors[key]}
              label={label}
              name={key}
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              hint={
                ["aadhaarCard", "panCard", "bloodGroupProof"].includes(key)
                  ? "White-background scan or full-page PDF · JPG, PNG, WEBP or PDF · up to 5 MB"
                  : "PDF, JPG, PNG or WEBP · up to 5 MB"
              }
              onChange={(event) => handleProof(key, event.target.files?.[0])}
              fileName={form.documents[key]?.name}
            />
          ))}
        </div>
      </div>
    </>
  ) : null;

export default EmployeeDocumentsStep;
