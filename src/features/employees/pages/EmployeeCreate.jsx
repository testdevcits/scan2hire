/* eslint-disable */
import { useApi } from "../../../contexts/ApiContext";
import { employeeUploadErrors } from "../utils/employeeUploadSize";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";

import PageContainer from "../../../components/layout/PageContainer";
import PageIntroBanner from "../../../components/layout/PageIntroBanner";
import { DynamicButton } from "../../../components/ui/Button";
import { SectionCard } from "../../../components/ui/ReusableCards";
import CalendarPicker from "../../../components/ui/CalendarPicker/CalendarPicker";
import InputField from "../../../components/ui/Input/InputField";
import EmployeeChecklist from "../components/EmployeeChecklist";
import {
  newEmployment,
  experienceError,
  qualificationHasSpecialization,
} from "../utils/employmentFields";
import EmployeeCreateReview from "../components/EmployeeCreateReview";
import { employeeCreateDocumentFields } from "../../documents/utils/employeeDocumentFields";
import { hasWhitePhotoBackground } from "../utils/photoBackground";
import { employeeDraft } from "../utils/employeeDraft";
import { bondEndDateFromDuration } from "../../../utils/bondDates";
import {
  validateAadhaarLetterFormat,
  validateWhiteBackgroundDocument,
} from "../../documents/utils/documentValidation";
import { AuthContext } from "../../../contexts/AuthContext";
import { useToast } from "../../../contexts/ToastContext";
import { useEmployee } from "../../../contexts/EmployeeContext";
import EmployeeCreateStepNavigation from "../components/EmployeeCreateStepNavigation";
import EmployeeEmploymentStep from "../components/EmployeeEmploymentStep";
import EmployeeBasicDetailsStep from "../components/EmployeeBasicDetailsStep";
import EmployeeBankDetailsStep from "../components/EmployeeBankDetailsStep";
import EmployeeAddressStep from "../components/EmployeeAddressStep";
import EmployeeDocumentsStep from "../components/EmployeeDocumentsStep";

const initialForm = {
  firstName: "",
  middleName: "",
  lastName: "",
  name: "",
  email: "",
  mobile: "",
  altMobile: "",
  gender: "Other",
  attendanceMode: "office",
  hrFileNo: "",
  fatherOrHusbandName: "",
  emergencyNumber: "",
  bloodGroup: "",
  trainingPeriod: "",
  salary: "",
  salaryOnHold: true,
  bondPeriodDuration: "",
  nextIncrementDate: "",
  bondEndDate: "",
  initialSalaryReviews: [],
  experienceType: "Fresher",
  totalExperienceYears: "",
  previousEmployments: [],
  qualifications: [],
  bankHolderName: "",
  bankAccountNumber: "",
  bankIfscCode: "",
  bankName: "",
  chequeNumber: "",
  chequeAccountNumber: "",
  chequeAmount: "",
  chequeDate: "",
  chequeBankName: "",
  bondDocumentCheque: false,
  resignationDate: "",
  leavingDate: "",
  password: "",
  department: "",
  designation: "",
  dob: "",
  celebrateDob: "",
  dateOfJoining: "",
  reportingManager: "",
  teamLead: "",
  employeeType: "Probation",
  address: { street: "", city: "", state: "", country: "India", pincode: "" },
  permanentAddress: { street: "", city: "", state: "", country: "India", pincode: "" },
  alternateAddress: { street: "", city: "", state: "", country: "India", pincode: "" },
  photo: null,
  salarySlips: [],
  documents: {},
  joiningChecklist: {
    idCard: false,
    credentials: false,
    tshirtBag: false,
    officeKeyPhoneSystem: false,
  },
  leavingChecklist: {
    idCardNotepadPen: false,
    credentials: false,
    tshirtBag: false,
    officeKeyPhoneSystem: false,
  },
  noDuesChecklist: { teamLeadProjectManager: false, itHead: false, hrHead: false },
};
const MAX_UPLOAD_SIZE = 5 * 1024 * 1024;
const dateInputValue = (value) => (value ? String(value).slice(0, 10) : "");
const employeeEditRequestCache = new Map();
const shareEmployeeEditRequest = (key, createRequest) => {
  if (!employeeEditRequestCache.has(key)) {
    const request = createRequest();
    employeeEditRequestCache.set(key, request);
    request.then(
      () => employeeEditRequestCache.delete(key),
      () => employeeEditRequestCache.delete(key)
    );
  }
  return employeeEditRequestCache.get(key);
};

const EmployeeCreate = () => {
  const { authApi, hrApi } = useApi();
  const { employeeId } = useParams();
  const isEditMode = Boolean(employeeId);
  const [useDefaultPassword, setUseDefaultPassword] = useState(false);
  const [defaultPasswordConfigured, setDefaultPasswordConfigured] = useState(false);
  useEffect(() => {
    if (!isEditMode)
      hrApi
        .getDefaultEmployeePasswordStatus()
        .then((res) => {
          const configured = res.data.configured === true;
          setDefaultPasswordConfigured(configured);
          setUseDefaultPassword(configured);
        })
        .catch(() => setDefaultPasswordConfigured(false));
  }, [isEditMode]);

  const [form, setForm] = useState(initialForm);
  const originalSalaryReviews = useRef([]);
  const [departments, setDepartments] = useState([]);
  const [employeeOptions, setEmployeeOptions] = useState([]);
  const [reportingManagerOptions, setReportingManagerOptions] = useState([]);
  const [masterOptions, setMasterOptions] = useState({
    bloodGroup: [],
    gender: [],
    qualification: [],
    employeeType: [],
    designation: [],
    trainingPeriod: [],
    bondPeriod: [],
  });
  const [uploadErrors, setUploadErrors] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [addressErrors, setAddressErrors] = useState({
    permanentAddress: {},
    alternateAddress: {},
  });
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(1);
  const { user } = useContext(AuthContext);
  const [hrModuleAccess, setHrModuleAccess] = useState(user?.moduleAccess || null);
  const [accessLoading, setAccessLoading] = useState(user?.role === "hr" && isEditMode);
  useEffect(() => {
    if (user?.role !== "hr" || !isEditMode) return undefined;
    let active = true;
    authApi
      .getProfile()
      .then((response) => {
        if (active) setHrModuleAccess(response.data.data?.moduleAccess || {});
      })
      .catch(() => {
        if (active) setHrModuleAccess({});
      })
      .finally(() => {
        if (active) setAccessLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authApi, isEditMode, user?.role]);
  const effectiveHrAccess = hrModuleAccess || user?.moduleAccess || {};
  const canEditEmployee =
    user?.role === "superadmin" ||
    (user?.role === "hr" && effectiveHrAccess.employees?.edit === true);
  const canEditEmployeeId =
    user?.role === "superadmin" ||
    (user?.role === "hr" &&
      (effectiveHrAccess.employeeIdentity?.edit === true ||
        effectiveHrAccess.employees?.editIdentity === true));
  const { createEmployee, invalidateEmployeesCache } = useEmployee();
  const toast = useToast();
  const navigate = useNavigate();
  const [editLoading, setEditLoading] = useState(false);
  const draftKey = user?._id || user?.id || user?.email;
  const [loadedDraftKey, setLoadedDraftKey] = useState(null);
  const [draftStatus, setDraftStatus] = useState("Loading draft…");
  const draftFinished = useRef(false);
  const draftReady = Boolean(draftKey && loadedDraftKey === draftKey);
  const employmentDetailsComplete = Boolean(
    form.dateOfJoining &&
    form.department &&
    form.designation &&
    form.employeeType &&
    form.attendanceMode &&
    form.salary
  );

  useEffect(() => {
    if (isEditMode || !draftKey || !["hr", "superadmin"].includes(user?.role)) return;
    let active = true;
    draftFinished.current = false;
    setLoadedDraftKey(null);
    setForm(initialForm);
    setStep(1);
    employeeDraft("get", draftKey)
      .then((draft) => {
        if (!active) return;
        setForm({
          ...initialForm,
          ...draft?.form,
          password: "",
          qualifications: (draft?.form?.qualifications || []).map((item) => ({
            ...item,
            id: item.id || crypto.randomUUID(),
          })),
          previousEmployments: (draft?.form?.previousEmployments || []).map(
            (item, index, items) => ({
              ...item,
              id: item.id || crypto.randomUUID(),
              documents: item.documents || {},
              isLastCompany: items.some((entry) => entry.isLastCompany)
                ? Boolean(item.isLastCompany)
                : index === items.length - 1,
            })
          ),
        });
        setStep(Number.isInteger(draft?.step) ? Math.min(7, Math.max(1, draft.step)) : 1);
        setDraftStatus(
          draft
            ? "Draft restored. Re-enter the temporary password before saving."
            : "Draft saves automatically in this browser."
        );
      })
      .catch(() => {
        if (active)
          setDraftStatus(
            "Browser draft storage is unavailable. Keep this page open to avoid losing changes."
          );
      })
      .finally(() => {
        if (active) setLoadedDraftKey(draftKey);
      });
    return () => {
      active = false;
    };
  }, [draftKey, user?.role, isEditMode]);

  useEffect(() => {
    if (isEditMode || !draftReady || draftFinished.current) return;
    const { password, ...draftForm } = form;
    let active = true;
    employeeDraft("put", draftKey, { form: draftForm, step, updatedAt: Date.now() }).catch(() => {
      if (active)
        setDraftStatus(
          "Draft could not be saved in this browser. Keep this page open to avoid losing changes."
        );
    });
    return () => {
      active = false;
    };
  }, [form, step, draftKey, draftReady, isEditMode]);
  const employeesPath = user?.role === "superadmin" ? "/admin/employees" : "/hr/employees";

  useEffect(() => {
    if (!isEditMode || !employeeId) return;
    let active = true;
    setEditLoading(true);
    shareEmployeeEditRequest(`employee:${employeeId}`, () => hrApi.getEmployee(employeeId))
      .then((response) => {
        if (!active) return;
        const data = response.data?.data || {};
        const scheduledReviews = (data.salaryReviewHistory || [])
          .filter((review) => review.status === "scheduled")
          .slice()
          .sort((left, right) =>
            String(left.effectiveDate)
              .slice(0, 10)
              .localeCompare(String(right.effectiveDate).slice(0, 10))
          )
          .map((review) => ({
            _id: review._id,
            effectiveDate: String(review.effectiveDate || "").slice(0, 10),
            incrementAmount: String(review.incrementAmount ?? ""),
            nextIncrementDate: String(review.nextIncrementDate || "").slice(0, 10),
            reason: review.reason || "",
          }));
        const storedNameParts = String(data.name || "")
          .trim()
          .split(/\s+/)
          .filter(Boolean);
        originalSalaryReviews.current = scheduledReviews.map((review) => ({ ...review }));
        setForm((current) => ({
          ...current,
          ...data,
          password: "",
          photo: null,
          documents: {},
          firstName: data.firstName || storedNameParts[0] || "",
          middleName: data.middleName || "",
          lastName: data.lastName || storedNameParts.slice(1).join(" "),
          dob: dateInputValue(data.dob),
          celebrateDob: dateInputValue(data.celebrateDob),
          dateOfJoining: dateInputValue(data.dateOfJoining),
          resignationDate: dateInputValue(data.resignationDate),
          leavingDate: dateInputValue(data.leavingDate),
          chequeDate: dateInputValue(data.chequeDate),
          initialSalaryReviews: scheduledReviews,
          teamLead: data.reportingManagerUser
            ? `hr:${data.reportingManagerUser._id || data.reportingManagerUser}`
            : data.teamLead?._id || data.teamLead || "",
          bondEndDate: dateInputValue(
            data.employeeRecords?.current?.bondEndDate || data.bondEndDate
          ),
          bondPeriodDuration:
            data.employeeRecords?.current?.bondPeriodDuration || data.bondPeriodDuration || "",
          qualifications: (data.qualifications || []).map((item) => ({
            ...item,
            id: item.id || crypto.randomUUID(),
            documents: item.documents || {},
          })),
          previousEmployments: (data.previousEmployments || []).map((item, index, items) => ({
            ...item,
            joiningDate: dateInputValue(item.joiningDate),
            leavingDate: dateInputValue(item.leavingDate),
            id: item.id || crypto.randomUUID(),
            documents: item.documents || {},
            isLastCompany: items.some((entry) => entry.isLastCompany)
              ? Boolean(item.isLastCompany)
              : index === items.length - 1,
          })),
          bondDocumentCheque: Boolean(
            data.chequeNumber || data.chequeAccountNumber || data.chequeAmount || data.chequeDate
          ),
          permanentAddress: data.permanentAddress || current.permanentAddress,
          alternateAddress: data.alternateAddress || current.alternateAddress,
        }));
      })
      .catch(() => toast.error("Unable to load employee for editing"))
      .finally(() => {
        if (active) setEditLoading(false);
      });
    return () => {
      active = false;
    };
  }, [employeeId, isEditMode, toast]);
  const departmentOptions = useMemo(
    () =>
      [
        ...new Set(
          departments.map((department) => String(department.name || "").trim()).filter(Boolean)
        ),
      ].sort(),
    [departments]
  );
  const teamLeadOptions = useMemo(
    () =>
      reportingManagerOptions.length
        ? reportingManagerOptions
        : employeeOptions.filter(
            (item) => item.workRole === "teamlead" || item.user?.role === "teamlead"
          ),
    [employeeOptions, reportingManagerOptions]
  );

  useEffect(() => {
    if (user?.role !== "hr" && user?.role !== "superadmin") return;
    let active = true;
    shareEmployeeEditRequest("employee-edit-options", () => hrApi.getEmployeeEditOptions())
      .then((response) => {
        if (!active) return;
        const options = response.data.data || {};
        const managers = options.reportingManagers || [];
        setDepartments(options.departments || []);
        setMasterOptions(
          Object.fromEntries(
            Object.entries(options.masterOptions || {}).map(([key, values]) => [
              key,
              values.map((item) => item.name),
            ])
          )
        );
        setEmployeeOptions(managers);
        setReportingManagerOptions(managers);
      })
      .catch(() => setDepartments([]));
    return () => {
      active = false;
    };
  }, [user?.role]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    if (["firstName", "lastName"].includes(name)) {
      setFieldErrors((current) => ({
        ...current,
        [name]: value.trim() ? "" : `${name === "firstName" ? "First" : "Last"} name is required`,
      }));
    }
    if (["bankAccountNumber"].includes(name) && !/^\d{0,18}$/.test(value)) return;
    if (name === "bankIfscCode" && !/^[a-zA-Z0-9]{0,11}$/.test(value)) return;
    if (["bankHolderName", "bankName"].includes(name) && !/^[a-zA-Z .'-]*$/.test(value)) return;
    if (name === "email") {
      const email = value.toLowerCase().trim();
      setForm((current) => ({ ...current, email }));
      setFieldErrors((current) => ({
        ...current,
        email:
          email &&
          !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(
            email
          )
            ? "Enter a valid email address, e.g. name@gmail.com"
            : "",
      }));
      return;
    }
    if (["mobile", "altMobile", "emergencyNumber"].includes(name)) {
      if (!/^\d{0,10}$/.test(value)) return;
      setFieldErrors((current) => ({ ...current, [name]: "" }));
    }
    if (["firstName", "middleName", "lastName", "fatherOrHusbandName"].includes(name)) {
      const titleCased = value
        .trimStart()
        .replace(/(^|\s)([a-z])/g, (_, separator, letter) => `${separator}${letter.toUpperCase()}`);
      setForm((current) => {
        const next = { ...current, [name]: titleCased };
        if (
          ["firstName", "middleName", "lastName"].includes(name) &&
          !String(current.bankHolderName || "").trim()
        ) {
          next.bankHolderName = [next.firstName, next.middleName, next.lastName]
            .filter(Boolean)
            .join(" ");
        }
        return next;
      });
      return;
    }
    setForm((current) => ({ ...current, [name]: value }));
  };
  const validateMobileField = (name, value) => {
    const labels = {
      mobile: "Mobile number",
      altMobile: "Alternate mobile",
      emergencyNumber: "Emergency contact",
    };
    if (!value && name !== "mobile") return "";
    if (!value) return "Mobile number is required";
    return /^[6-9]\d{9}$/.test(value)
      ? ""
      : `${labels[name]} must be 10 digits and start with 6, 7, 8 or 9`;
  };
  const validateBankDetails = () => {
    const errors = {};
    if (form.bankHolderName && !/^[a-zA-Z][a-zA-Z .'-]{1,99}$/.test(form.bankHolderName.trim()))
      errors.bankHolderName = "Enter a valid name";
    if (form.bankName && !/^[a-zA-Z][a-zA-Z .'-]{1,99}$/.test(form.bankName.trim()))
      errors.bankName = "Enter a valid bank name";
    if (form.bankAccountNumber && !/^\d{6,18}$/.test(form.bankAccountNumber))
      errors.bankAccountNumber = "Account number must be 6-18 digits";
    if (form.bankIfscCode && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.bankIfscCode.toUpperCase()))
      errors.bankIfscCode = "Enter a valid IFSC code";
    return errors;
  };
  const validateBirthDates = () => {
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    const errors = {};
    if (form.dob && form.dob > today) errors.dob = "Date of birth must be in the past";
    if (form.celebrateDob && form.celebrateDob > today)
      errors.celebrateDob = "Birthday must be today or a past date";
    return errors;
  };
  const scrollToFirstError = () => {
    setTimeout(() => {
      const target = document.querySelector('[aria-invalid="true"], [data-invalid="true"]');
      if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 0);
  };
  const handleMobileBlur = (event) => {
    const { name, value } = event.target;
    setFieldErrors((current) => ({ ...current, [name]: validateMobileField(name, value) }));
  };
  const handleSelect = (name) => (value) =>
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === "experienceType" &&
      value === "Experienced" &&
      !current.previousEmployments.length
        ? { previousEmployments: [newEmployment(true)] }
        : {}),
    }));
  const handleBondPeriodSelect = (value) =>
    setForm((current) => ({
      ...current,
      bondPeriodDuration: value,
      bondEndDate: value ? bondEndDateFromDuration(current.dateOfJoining, value) : "",
    }));
  useEffect(() => {
    const fullName = [form.firstName, form.middleName, form.lastName]
      .filter(Boolean)
      .join(" ")
      .trim();
    if (fullName && String(form.bankHolderName || "").trim() !== fullName)
      setForm((current) => ({ ...current, bankHolderName: fullName }));
  }, [form.firstName, form.middleName, form.lastName, form.bankHolderName]);
  const addQualification = () =>
    setForm((current) => ({
      ...current,
      qualifications: [
        ...current.qualifications,
        {
          id: crypto.randomUUID(),
          level: "",
          course: "",
          institute: "",
          passingYear: "",
          percentage: "",
          documents: {},
        },
      ],
    }));
  const updateQualification = (index, key, value) =>
    setForm((current) => ({
      ...current,
      qualifications: current.qualifications.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              [key]: value,
              ...(key === "level" && !qualificationHasSpecialization(value) ? { course: "" } : {}),
            }
          : item
      ),
    }));

  const validateAddress = (address = {}) => {
    const errors = {};
    if (!String(address.street || "").trim()) errors.street = "Address is required";
    if (!String(address.city || "").trim()) errors.city = "City is required";
    if (!String(address.state || "").trim()) errors.state = "State is required";
    if (!String(address.country || "").trim()) errors.country = "Country is required";
    if (!/^\d{6}$/.test(String(address.pincode || "")))
      errors.pincode = "Enter a valid 6-digit pincode";
    return errors;
  };
  const handleNamedAddressChange = (addressKey) => (event) => {
    const { name, value } = event.target;
    if (name === "pincode" && !/^\d{0,6}$/.test(value)) return;
    setForm((current) => {
      const nextAddress = { ...current[addressKey], [name]: value };
      setAddressErrors((errors) => ({
        ...errors,
        [addressKey]: { ...errors[addressKey], [name]: validateAddress(nextAddress)[name] || "" },
      }));
      return { ...current, [addressKey]: nextAddress };
    });
  };
  const handleChecklist = (group, key, value) =>
    setForm((current) => ({ ...current, [group]: { ...current[group], [key]: value } }));

  const fileToPayload = async (file) => {
    if (!file) return null;
    if (file.size > MAX_UPLOAD_SIZE) {
      toast.error(`${file.name || "This file"} is too large. Maximum allowed size is 5 MB.`);
      return null;
    }
    const dataUri = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    return { dataUri, name: file.name, type: file.type };
  };
  const handleProof = async (key, file) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type)) {
      toast.error("Upload documents as PDF, JPG, PNG or WEBP files.");
      return;
    }
    if (
      ["aadhaarCard", "panCard", "bloodGroupProof"].includes(key) &&
      !(await validateWhiteBackgroundDocument(file))
    ) {
      toast.error(
        "Use a clear scan with a white or light background, or upload the full-page PDF."
      );
      return;
    }
    if (key === "aadhaarCard" && !(await validateAadhaarLetterFormat(file))) {
      toast.error(
        "Upload the full-page Aadhaar letter image in portrait format, or upload its PDF."
      );
      return;
    }
    try {
      const payload = await fileToPayload(file);
      if (!payload) return;
      setForm((current) => ({ ...current, documents: { ...current.documents, [key]: payload } }));
    } catch {
      toast.error("Unable to read the selected file");
    }
  };
  const handleQualificationMarksheet = async (index, file) => {
    if (!file) return;
    const qualificationId = form.qualifications[index]?.id;
    if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type)) {
      toast.error("Select a JPG, PNG, WEBP or PDF marksheet.");
      return;
    }
    try {
      const payload = await fileToPayload(file);
      if (!payload) return;
      setForm((current) => ({
        ...current,
        qualifications: current.qualifications.map((item) =>
          item.id === qualificationId
            ? { ...item, documents: { ...item.documents, marksheet: payload } }
            : item
        ),
      }));
    } catch {
      toast.error("Unable to read the selected marksheet");
    }
  };
  const handlePhoto = async (file) => {
    if (!file) return;
    if (file.size > MAX_UPLOAD_SIZE) {
      toast.error("Employee photo must be 5 MB or smaller.");
      return;
    }
    try {
      if (!(await hasWhitePhotoBackground(file))) {
        toast.error("Employee photo must have a white background.");
        return;
      }
      const payload = await fileToPayload(file);
      if (payload) setForm((current) => ({ ...current, photo: payload }));
    } catch {
      toast.error("Unable to read the selected photo");
    }
  };
  const handleEmploymentFiles = async (companyId, key, files) => {
    const selected = Array.from(files || []);
    if (!selected.length) return;
    if (selected.length > 1 && key !== "salarySlips") {
      toast.error(
        "Select one file per document. Salary slips can be uploaded as one or multiple PDFs."
      );
      return;
    }
    if (
      selected.some(
        (file) =>
          file.size > MAX_UPLOAD_SIZE ||
          !["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type)
      )
    ) {
      toast.error("Company documents must be JPG, PNG, WEBP or PDF and 5 MB or smaller.");
      return;
    }
    if (
      (key === "salarySlips" || key === "bankStatement") &&
      selected.some((file) => file.type !== "application/pdf")
    ) {
      toast.error("Upload the last 3 months as one PDF for this document.");
      return;
    }
    try {
      const payloads = await Promise.all(selected.map(fileToPayload));
      setForm((current) => ({
        ...current,
        previousEmployments: current.previousEmployments.map((item) =>
          item.id === companyId
            ? {
                ...item,
                documents: {
                  ...item.documents,
                  [key]: key === "salarySlips" ? payloads : payloads[0],
                },
              }
            : item
        ),
      }));
    } catch {
      toast.error("Unable to read company documents.");
    }
  };
  const nextStep = (event) => {
    event?.preventDefault();
    if (step === 1) {
      const birthErrors = validateBirthDates();
      setFieldErrors((current) => ({ ...current, ...birthErrors }));
      if (Object.keys(birthErrors).length) {
        toast.error(Object.values(birthErrors)[0]);
        scrollToFirstError();
        return;
      }
      const mobileErrors = Object.fromEntries(
        ["mobile", "altMobile", "emergencyNumber"].map((name) => [
          name,
          validateMobileField(name, form[name]),
        ])
      );
      setFieldErrors((current) => ({ ...current, ...mobileErrors }));
      if (Object.values(mobileErrors).some(Boolean)) {
        toast.error("Please correct the highlighted mobile numbers");
        scrollToFirstError();
        return;
      }
      const emailError = !form.email.trim()
        ? "Email is required"
        : !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(
              form.email
            )
          ? "Enter a valid email address, e.g. name@gmail.com"
          : "";
      setFieldErrors((current) => ({ ...current, email: emailError }));
      const nameErrors = {
        firstName: form.firstName.trim() ? "" : "First name is required",
        lastName: form.lastName.trim() ? "" : "Last name is required",
      };
      setFieldErrors((current) => ({ ...current, ...nameErrors }));
      if (Object.values(nameErrors).some(Boolean) || emailError) {
        toast.error("First name and last name are required");
        scrollToFirstError();
        return;
      }
    }
    if (step === 2 || step === 5) {
      const error = experienceError(form, step === 5);
      if (error) {
        toast.error(error);
        return;
      }
    }
    if (
      step === 2 &&
      (!form.dateOfJoining || !form.department || !form.designation || !form.employeeType)
    ) {
      toast.error(
        "Complete joining date, department, designation and employee type before continuing"
      );
      return;
    }
    if (
      step === 2 &&
      form.salary !== "" &&
      (Number.isNaN(Number(form.salary)) || Number(form.salary) < 0)
    ) {
      toast.error("Enter a valid salary");
      return;
    }
    if (step === 2) {
      const fullName = [form.firstName, form.middleName, form.lastName]
        .map((value) => String(value || "").trim())
        .filter(Boolean)
        .join(" ");
      if (fullName) setForm((current) => ({ ...current, bankHolderName: fullName }));
    }
    if (step === 3) {
      const bankErrors = validateBankDetails();
      if (Object.keys(bankErrors).length) {
        toast.error(Object.values(bankErrors)[0]);
        scrollToFirstError();
        return;
      }
    }
    if (step === 4) {
      const permanentErrors = validateAddress(form.permanentAddress);
      const alternateErrors = validateAddress(form.alternateAddress);
      setAddressErrors({ permanentAddress: permanentErrors, alternateAddress: alternateErrors });
      if (Object.keys(permanentErrors).length || Object.keys(alternateErrors).length) {
        toast.error("Complete both addresses with a valid 6-digit pincode");
        scrollToFirstError();
        return;
      }
    }
    setStep((value) => Math.min(7, value + 1));
  };

  const saveEditedSalaryReviews = async () => {
    const reviews = (form.initialSalaryReviews || []).slice();
    if (!reviews.length) return;
    const sorted = reviews
      .slice()
      .sort((left, right) => left.effectiveDate.localeCompare(right.effectiveDate));
    const originalIds = originalSalaryReviews.current.map((review) => review._id);
    const sortedExistingIds = sorted.filter((review) => review._id).map((review) => review._id);
    if (originalIds.some((id, index) => sortedExistingIds[index] !== id)) {
      throw new Error(
        "Keep saved salary increments in their current date order. Update the dates without moving one past another."
      );
    }
    let plannedSalary = Number(form.salary);
    if (!Number.isFinite(plannedSalary) || plannedSalary < 0)
      throw new Error("Enter a valid current salary before saving increments.");
    let previousDate = "";
    const latestSavedDate =
      originalSalaryReviews.current
        .map((review) => review.effectiveDate)
        .sort()
        .at(-1) || "";
    for (const review of sorted) {
      const amount = Number(review.incrementAmount);
      if (
        !review.effectiveDate ||
        !review.nextIncrementDate ||
        review.nextIncrementDate <= review.effectiveDate ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !review.reason?.trim()
      ) {
        throw new Error(
          "Complete each scheduled increment with a date, positive amount, later next review date, and remarks."
        );
      }
      if (
        !review._id &&
        review.effectiveDate <=
          new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).format(new Date())
      ) {
        throw new Error("New salary increments must have a future effective date.");
      }
      if (previousDate && review.effectiveDate <= previousDate)
        throw new Error("Schedule salary increments in increasing date order.");
      if (!review._id && latestSavedDate && review.effectiveDate <= latestSavedDate)
        throw new Error("New increments must be scheduled after the saved increments.");
      if (review._id) {
        await hrApi.updateSalaryIncrement(employeeId, review._id, {
          effectiveDate: review.effectiveDate,
          newSalary: plannedSalary + amount,
          nextIncrementDate: review.nextIncrementDate,
          reason: review.reason.trim(),
        });
      } else {
        const response = await hrApi.addSalaryIncrement(employeeId, {
          effectiveDate: review.effectiveDate,
          incrementAmount: amount,
          nextIncrementDate: review.nextIncrementDate,
          reason: review.reason.trim(),
        });
        const incrementId = response.data?.incrementId;
        if (incrementId) {
          review._id = incrementId;
          setForm((current) => ({
            ...current,
            initialSalaryReviews: current.initialSalaryReviews.map((item) =>
              item._clientId === review._clientId
                ? { ...item, _id: incrementId, _clientId: undefined }
                : item
            ),
          }));
        }
      }
      plannedSalary += amount;
      previousDate = review.effectiveDate;
    }
    const refreshed = await hrApi.getEmployee(employeeId);
    const savedReviews = (refreshed.data?.data?.salaryReviewHistory || [])
      .filter((review) => review.status === "scheduled")
      .slice()
      .sort((left, right) =>
        String(left.effectiveDate)
          .slice(0, 10)
          .localeCompare(String(right.effectiveDate).slice(0, 10))
      )
      .map((review) => ({
        _id: review._id,
        effectiveDate: String(review.effectiveDate || "").slice(0, 10),
        incrementAmount: String(review.incrementAmount ?? ""),
        nextIncrementDate: String(review.nextIncrementDate || "").slice(0, 10),
        reason: review.reason || "",
      }));
    originalSalaryReviews.current = savedReviews.map((review) => ({ ...review }));
    setForm((current) => ({ ...current, initialSalaryReviews: savedReviews }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (step !== 7 || saving) return;
    if (!event.currentTarget.form?.reportValidity()) return;
    if (
      !form.firstName.trim() ||
      !form.lastName.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
    ) {
      setFieldErrors((current) => ({
        ...current,
        firstName: form.firstName.trim() ? "" : "First name is required",
        lastName: form.lastName.trim() ? "" : "Last name is required",
      }));
      setStep(1);
      toast.error("First name and last name are required");
      scrollToFirstError();
      return;
    }
    if (!form.dateOfJoining || !form.department || !form.designation || !form.employeeType) {
      setStep(2);
      toast.error("Complete joining date, department, designation and employee type before saving");
      return;
    }
    const bankErrors = validateBankDetails();
    if (Object.keys(bankErrors).length) {
      setStep(3);
      toast.error(Object.values(bankErrors)[0]);
      return;
    }
    const permanentErrors = validateAddress(form.permanentAddress);
    const alternateErrors = validateAddress(form.alternateAddress);
    if (Object.keys(permanentErrors).length || Object.keys(alternateErrors).length) {
      setAddressErrors({ permanentAddress: permanentErrors, alternateAddress: alternateErrors });
      setStep(4);
      toast.error("Complete both addresses with a valid 6-digit pincode");
      return;
    }
    const birthErrors = validateBirthDates();
    if (Object.keys(birthErrors).length) {
      setFieldErrors((current) => ({ ...current, ...birthErrors }));
      setStep(1);
      toast.error(Object.values(birthErrors)[0]);
      return;
    }
    if (!isEditMode && !useDefaultPassword && !form.password) {
      setStep(1);
      toast.error("Please enter the temporary password before adding the employee.");
      return;
    }
    if (
      !/^[6-9]\d{9}$/.test(form.mobile) ||
      (form.altMobile && !/^[6-9]\d{9}$/.test(form.altMobile)) ||
      (form.emergencyNumber && !/^[6-9]\d{9}$/.test(form.emergencyNumber))
    ) {
      setStep(1);
      toast.error("Please enter valid Indian mobile numbers.");
      return;
    }
    const error = experienceError(form);
    if (error) {
      setStep(5);
      toast.error(error);
      return;
    }
    setSaving(true);
    let profileSaved = false;
    try {
      const payload = {
        ...form,
        ...(canEditEmployeeId && isEditMode
          ? { employeeId: form.employeeId, hrFileNo: form.hrFileNo }
          : { employeeId: undefined, hrFileNo: undefined }),
        ...(!isEditMode ? { bondEndDate: undefined } : {}),
        useDefaultPassword: !isEditMode && useDefaultPassword,
        password: useDefaultPassword ? "" : form.password,
        salaryOnHold: Boolean(form.salaryOnHold),
        ...(isEditMode
          ? {
              employeeRecords: {
                current: {
                  bondEndDate: form.bondEndDate,
                  bondPeriodDuration: form.bondPeriodDuration,
                },
              },
            }
          : {}),
        previousEmployments: form.experienceType === "Experienced" ? form.previousEmployments : [],
        totalExperienceYears: form.experienceType === "Experienced" ? form.totalExperienceYears : 0,
        salarySlips: [],
        documents: Object.fromEntries(
          employeeCreateDocumentFields
            .filter(([key]) => form.documents[key])
            .map(([key]) => [key, form.documents[key]])
        ),
        chequeBankName: form.bankName,
        name: `${form.firstName.trim()} ${form.middleName.trim()} ${form.lastName.trim()}`
          .replace(/\s+/g, " ")
          .trim(),
      };
      const sizeErrors = employeeUploadErrors(payload);
      setUploadErrors(sizeErrors);
      if (Object.keys(sizeErrors).length) {
        setStep(
          Object.keys(sizeErrors).some((key) => key.startsWith("qualification-marksheet-")) ? 2 : 5
        );
        toast.error("Uploads are too large together. Reduce the files marked below.");
        return;
      }
      if (isEditMode) {
        const { password, photo, documents, ...profilePayload } = payload;
        await hrApi.updateEmployee(employeeId, profilePayload);
        invalidateEmployeesCache();
        profileSaved = true;
        await saveEditedSalaryReviews();
        const documentPayload = { ...documents, ...(photo ? { photo } : {}) };
        if (Object.keys(documentPayload).length)
          await hrApi.updateEmployeeDocuments(employeeId, documentPayload);
      } else await createEmployee(payload);
      draftFinished.current = true;
      try {
        await employeeDraft("delete", draftKey);
      } catch {
        toast.warning("Employee saved, but the browser draft could not be cleared.");
      }
      toast.success(isEditMode ? "Employee updated successfully" : "Employee added successfully");
      navigate(employeesPath, { replace: true });
    } catch (error) {
      toast.error(
        profileSaved
          ? `Employee details saved, but salary increments could not be saved: ${error.response?.data?.message || error.message}`
          : error.response?.status === 413
            ? "Uploads exceed the server request limit. Compress the selected files and try again."
            : error.response?.data?.message ||
              "Unable to add employee. Check your connection and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  if (user?.role !== "hr" && user?.role !== "superadmin") {
    return <Navigate to={employeesPath} replace />;
  }

  if (isEditMode && accessLoading)
    return (
      <div className="p-4 text-sm" role="status">
        Checking employee edit access…
      </div>
    );

  if (isEditMode && !canEditEmployee) {
    return <Navigate to={employeesPath} replace />;
  }

  if ((!isEditMode && !draftReady && draftKey) || editLoading)
    return (
      <div className="p-4 text-sm" role="status">
        Loading employee details…
      </div>
    );

  return (
    <PageContainer width="7" className="space-y-4">
      <PageIntroBanner
        title={isEditMode ? "Edit Employee" : "Add Employee"}
        description={
          isEditMode
            ? "Update employee details step by step."
            : "Create an employee profile and login access."
        }
        actions={
          <DynamicButton
            variant="secondary"
            text="Back to Employees"
            onClick={() => navigate(employeesPath)}
          />
        }
      />

      {!isEditMode && (
        <p role="status" className="text-xs text-gray-500 dark:text-gray-400">
          {draftKey ? draftStatus : "Draft saving requires a signed-in account."} Temporary
          passwords are not stored.
        </p>
      )}
      <EmployeeCreateStepNavigation step={step} onChange={setStep} />

      <SectionCard contentClassName="!p-0">
        <form
          onSubmit={(event) => event.preventDefault()}
          autoComplete="off"
          className="grid grid-cols-1 items-start gap-4 p-4 md:grid-cols-3 sm:p-5"
        >
          <EmployeeBasicDetailsStep
            step={step}
            form={form}
            setForm={setForm}
            fieldErrors={fieldErrors}
            handleChange={handleChange}
            handleMobileBlur={handleMobileBlur}
            handleSelect={handleSelect}
            masterOptions={masterOptions}
            isEditMode={isEditMode}
            canEditEmployeeId={canEditEmployeeId}
            useDefaultPassword={useDefaultPassword}
            setUseDefaultPassword={setUseDefaultPassword}
            defaultPasswordConfigured={defaultPasswordConfigured}
          />

          <EmployeeEmploymentStep
            step={step}
            form={form}
            setForm={setForm}
            handleChange={handleChange}
            handleSelect={handleSelect}
            handleBondPeriodSelect={handleBondPeriodSelect}
            departmentOptions={departmentOptions}
            masterOptions={masterOptions}
            teamLeadOptions={teamLeadOptions}
            isEditMode={isEditMode}
            employmentDetailsComplete={employmentDetailsComplete}
            addQualification={addQualification}
            updateQualification={updateQualification}
            uploadErrors={uploadErrors}
            handleQualificationMarksheet={handleQualificationMarksheet}
            handleEmploymentFiles={handleEmploymentFiles}
          />

          <EmployeeBankDetailsStep step={step} form={form} handleChange={handleChange} />
          <EmployeeAddressStep
            step={step}
            form={form}
            setForm={setForm}
            addressErrors={addressErrors}
            handleNamedAddressChange={handleNamedAddressChange}
          />
          <EmployeeDocumentsStep
            step={step}
            form={form}
            setForm={setForm}
            uploadErrors={uploadErrors}
            handleEmploymentFiles={handleEmploymentFiles}
            handlePhoto={handlePhoto}
            handleProof={handleProof}
          />

          {step === 6 ? (
            <div className="md:col-span-3 space-y-6">
              <EmployeeChecklist value={form} onChange={handleChecklist} />
            </div>
          ) : null}

          {step === 7 ? (
            <EmployeeCreateReview
              isEditMode={isEditMode}
              form={{ ...form, useDefaultPassword }}
              employees={employeeOptions}
              onEdit={setStep}
            />
          ) : null}

          <div className="flex justify-between border-t border-gray-100 pt-4 dark:border-gray-800 md:col-span-3">
            <DynamicButton
              type="button"
              variant="secondary"
              text="Previous"
              disabled={step === 1}
              onClick={() => setStep((value) => Math.max(1, value - 1))}
            />
            <div className="flex gap-2">
              {step < 7 ? (
                <DynamicButton key="next-step" type="button" text="Next" onClick={nextStep} />
              ) : (
                <DynamicButton
                  key="save-employee"
                  type="button"
                  onClick={handleSubmit}
                  text={isEditMode ? "Update Employee" : "Add Employee"}
                  loading={saving}
                  className="min-w-40"
                />
              )}
            </div>
          </div>
        </form>
      </SectionCard>
    </PageContainer>
  );
};

export default EmployeeCreate;
