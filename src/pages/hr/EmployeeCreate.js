import Checkbox from "../../components/common/Checkbox";
/* eslint-disable */
import { useApi } from "../../contexts/ApiContext";
import { employeeUploadErrors, employeeUpdateRequests } from "../../utils/employeeUploadSize";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { FiDownload, FiEye, FiPlus, FiX } from "react-icons/fi";

import AddressFields from "../../components/common/AddressFields";
import Button from "../../components/common/Button";
import CommonLoader from "../../components/common/CommonLoader";
import CalendarPicker from "../../components/common/CalendarPicker";
import FileUploadField from "../../components/common/FileUploadField";
import FilePreviewModal from "../../components/common/FilePreviewModal";
import PdfDocumentViewer from "../../components/documents/PdfDocumentViewer";
import InputField from "../../components/common/InputField";
import CustomDropdown from "../../components/common/CustomDropdown";
import EmployeeChecklist from "../../components/common/EmployeeChecklist";
import EmploymentHistory from "../../components/common/EmploymentHistory";
import { newEmployment, experienceError } from "../../utils/employmentFields";
import EmployeeCreateReview from "../../components/common/EmployeeCreateReview";
import { employeeCreateDocumentFields } from "../../utils/employeeDocumentFields";
import { hasWhitePhotoBackground } from "../../utils/photoBackground";
import { employeeDraft } from "../../utils/employeeDraft";
import { bondEndDateFromDuration } from "../../utils/bondDates";
import { validateAadhaarLetterFormat, validateWhiteBackgroundDocument } from "../../utils/documentValidation";
import { AuthContext } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { useEmployee } from "../../contexts/Hr/EmployeeContext";

const initialForm = {
  firstName: "",
  middleName: "",
  lastName: "",
  name: "",
  email: "",
  personalEmail: "",
  mobile: "",
  altMobile: "", gender: "Other", attendanceMode: "office",
  hrFileNo: "", fatherOrHusbandName: "", emergencyNumber: "", bloodGroup: "", trainingPeriod: "", salary: "", salaryOnHold: true, bondPeriodDuration: "", nextIncrementDate: "", bondEndDate: "", initialSalaryReviews: [],
  experienceType: "Fresher", totalExperienceYears: "", previousEmployments: [],
  qualifications: [],
  bankHolderName: "", bankAccountNumber: "", bankIfscCode: "", bankName: "",
  chequeNumber: "", chequeAccountNumber: "", chequeAmount: "", chequeDate: "", chequeBankName: "", bondDocumentCheque: false,
  resignationDate: "", leavingDate: "",
  password: "",
  department: "",
  designation: "",
  dob: "", celebrateDob: "",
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
  removedDocuments: [],
  joiningChecklist: { idCard: false, credentials: false, tshirtBag: false, officeKeyPhoneSystem: false },
  leavingChecklist: { idCardNotepadPen: false, credentials: false, tshirtBag: false, officeKeyPhoneSystem: false },
  noDuesChecklist: { teamLeadProjectManager: false, itHead: false, hrHead: false },
};
const MAX_UPLOAD_SIZE = 5 * 1024 * 1024;
const qualificationHasSpecialization = (level = "") => !/^(10(?:th|ᵗʰ)?|tenth)\b/i.test(String(level).trim());
const dateInputValue = (value) => value ? String(value).slice(0, 10) : "";
const currentDateValue = () => {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const values = Object.fromEntries(parts.filter(({ type }) => type !== "literal").map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};
const employeeEditRequestCache = new Map();
const shareEmployeeEditRequest = (key, createRequest) => {
  if (!employeeEditRequestCache.has(key)) {
    const request = createRequest();
    employeeEditRequestCache.set(key, request);
    request.then(() => employeeEditRequestCache.delete(key), () => employeeEditRequestCache.delete(key));
  }
  return employeeEditRequestCache.get(key);
};


const EmployeeCreate = () => {
  const { authApi, hrApi } = useApi();
  const { employeeId } = useParams();
  const isEditMode = Boolean(employeeId);
  const [useDefaultPassword, setUseDefaultPassword] = useState(false);
  const [defaultPasswordConfigured, setDefaultPasswordConfigured] = useState(false);
  useEffect(() => { if (!isEditMode) hrApi.getDefaultEmployeePasswordStatus().then(res => { const configured = res.data.configured === true; setDefaultPasswordConfigured(configured); setUseDefaultPassword(configured); }).catch(() => setDefaultPasswordConfigured(false)); }, [isEditMode]);

  const [form, setForm] = useState(initialForm);
  const originalSalaryReviews = useRef([]);
  const documentReadVersions = useRef({});
  const [departments, setDepartments] = useState([]);
  const [employeeOptions, setEmployeeOptions] = useState([]);
  const [reportingManagerOptions, setReportingManagerOptions] = useState([]);
  const [masterOptions, setMasterOptions] = useState({ bloodGroup: [], gender: [], qualification: [], employeeType: [], designation: [], trainingPeriod: [], bondPeriod: [], totalExperience: [] });
  const [uploadErrors, setUploadErrors] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [addressErrors, setAddressErrors] = useState({ permanentAddress: {}, alternateAddress: {} });
  const [saving, setSaving] = useState(false);
  const [emailChecking, setEmailChecking] = useState(false);
  const [emailVerified, setEmailVerified] = useState("");
  const [savedDocuments, setExistingDocuments] = useState({});
  const existingDocuments = Object.fromEntries(Object.entries(savedDocuments).filter(([key]) => !(form.removedDocuments || []).includes(key)));
  const [documentPreview, setDocumentPreview] = useState(null);
  const previewRequest = useRef(0);
  useEffect(() => () => { previewRequest.current += 1; }, [employeeId]);
  const [step, setStep] = useState(1);
  const { user } = useContext(AuthContext);
  const [hrModuleAccess, setHrModuleAccess] = useState(user?.moduleAccess || null);
  const [accessLoading, setAccessLoading] = useState(user?.role === "hr" && isEditMode);
  useEffect(() => {
    if (user?.role !== "hr" || !isEditMode) return undefined;
    let active = true;
    authApi.getProfile()
      .then((response) => { if (active) setHrModuleAccess(response.data.data?.moduleAccess || {}); })
      .catch(() => { if (active) setHrModuleAccess({}); })
      .finally(() => { if (active) setAccessLoading(false); });
    return () => { active = false; };
  }, [authApi, isEditMode, user?.role]);
  const effectiveHrAccess = hrModuleAccess || user?.moduleAccess || {};
  const canViewEmployeeDocuments = user?.role !== "hr" || (effectiveHrAccess.employees?.view === true && effectiveHrAccess.employeeDocuments?.view === true);
  const canDownloadEmployeeDocuments = user?.role !== "hr" || (effectiveHrAccess.employees?.view === true && effectiveHrAccess.employeeDocuments?.download === true);
  const canEditEmployee = user?.role === "superadmin"
    || (user?.role === "hr" && effectiveHrAccess.employees?.edit === true);
  const canEditEmployeeId = user?.role === "superadmin"
    || (user?.role === "hr" && (effectiveHrAccess.employeeIdentity?.edit === true || effectiveHrAccess.employees?.editIdentity === true));
  const downloadEmployeeDocument = async (url, label) => {
    if (!employeeId || !canDownloadEmployeeDocuments) return;
    try {
      const response = await hrApi.downloadEmployeeDocument(employeeId, url, label || "Employee Document");
      const blob = response.data;
      const mime = response.headers["content-type"] || blob.type || "application/octet-stream";
      const extension = mime.includes("pdf") ? "pdf" : mime.includes("jpeg") ? "jpg" : mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "file";
      const safeLabel = String(label || "Employee Document").replace(/[\\/:*?\"<>|]/g, "-").trim();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `${safeLabel}.${extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to download document");
    }
  };
  const closeDocumentPreview = () => {
    previewRequest.current += 1;
    setDocumentPreview(null);
  };
  const previewEmployeeDocument = async (url, label, type = "") => {
    if (!url || !canViewEmployeeDocuments) return;
    const requestId = ++previewRequest.current;
    setDocumentPreview(null);
    const showPreview = (preview) => { if (requestId === previewRequest.current) setDocumentPreview({ ...preview, requestId }); };
    const documentUrl = String(url);
    const normalizedType = String(type).toLowerCase();
    const isDataUri = documentUrl.startsWith("data:");
    let isPdf = normalizedType.includes("pdf") || /^data:application\/pdf/i.test(documentUrl) || /\.pdf(?:$|[?#])/i.test(documentUrl);
    const isImage = !isPdf && (normalizedType.includes("image") || ["jpg", "jpeg", "png", "webp", "gif", "bmp", "svg"].includes(normalizedType) || /^data:image\//i.test(documentUrl) || /\.(jpe?g|png|webp|gif|bmp|svg)(?:$|[?#])/i.test(documentUrl));
    try {
      if (isDataUri && isPdf) {
        const blob = await (await fetch(documentUrl)).blob();
        showPreview({ title: label || "Employee document", bytes: await blob.arrayBuffer(), previewType: "pdf" });
        return;
      }
      if (isDataUri && isImage) {
        showPreview({ title: label || "Employee document", url: documentUrl, previewType: "image" });
        return;
      }
      if (!isImage) {
        const response = await hrApi.previewEmployeeDocument(url);
        const bytes = await response.data.arrayBuffer();
        const signature = new TextDecoder().decode(bytes.slice(0, 5));
        isPdf = isPdf || signature === "%PDF-" || String(response.headers?.["content-type"] || response.data?.type || "").toLowerCase().includes("pdf");
        if (!isPdf) throw new Error("This file format cannot be previewed here.");
        showPreview({ title: label || "Employee document", bytes, previewType: "pdf" });
        return;
      }
      showPreview({ title: label || "Employee document", url: documentUrl, previewType: "image" });
    } catch (error) {
      if (requestId === previewRequest.current) toast.error(error.response?.data?.message || "Unable to view document");
    }
  };
  const { createEmployee, invalidateEmployeesCache } = useEmployee();
  const toast = useToast();
  const navigate = useNavigate();
  const [editLoading, setEditLoading] = useState(false);
  const [editLoadError, setEditLoadError] = useState(false);
  const draftOwner = user?._id || user?.id || user?.email;
  const draftKey = draftOwner ? (isEditMode ? `${draftOwner}:edit:${employeeId}` : draftOwner) : null;
  const editDraftBase = useRef(null);
  const [loadedDraftKey, setLoadedDraftKey] = useState(null);
  const [draftStatus, setDraftStatus] = useState("Loading draft…");
  const draftFinished = useRef(false);
  const draftReady = Boolean(draftKey && loadedDraftKey === draftKey);
  const employmentDetailsComplete = Boolean(form.dateOfJoining && form.department && form.designation && form.employeeType && form.attendanceMode && form.salary);
  const generatedOfficialEmail = useMemo(() => {
    const first = String(form.firstName || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const last = String(form.lastName || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    return first && last ? `${first}${last}@conative.in` : "";
  }, [form.firstName, form.lastName]);

  useEffect(() => {
    if (isEditMode || !draftKey || !["hr", "superadmin"].includes(user?.role)) return;
    let active = true;
    draftFinished.current = false;
    setLoadedDraftKey(null);
    setForm(initialForm);
    setStep(1);
    employeeDraft("get", draftKey).then((draft) => {
      if (!active) return;
      setForm({ ...initialForm, ...draft?.form, password: "", qualifications: (draft?.form?.qualifications || []).map((item) => ({ ...item, id: item.id || crypto.randomUUID() })), previousEmployments: (draft?.form?.previousEmployments || []).map((item, index, items) => ({ ...item, id: item.id || crypto.randomUUID(), documents: item.documents || {}, isLastCompany: items.some((entry) => entry.isLastCompany) ? Boolean(item.isLastCompany) : index === items.length - 1 })) });
      setStep(Number.isInteger(draft?.step) ? Math.min(7, Math.max(1, draft.step)) : 1);
      setDraftStatus(draft ? "Draft restored. Re-enter the temporary password before saving." : "Draft saves automatically in this browser.");
    }).catch(() => {
      if (active) setDraftStatus("Browser draft storage is unavailable. Keep this page open to avoid losing changes.");
    }).finally(() => { if (active) setLoadedDraftKey(draftKey); });
    return () => { active = false; };
  }, [draftKey, user?.role, isEditMode]);

  useEffect(() => {
    if (!draftReady || draftFinished.current) return;
    const { password, ...draftValues } = form;
    const draftForm = isEditMode
      ? Object.fromEntries(Object.entries(draftValues).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(editDraftBase.current?.[key])))
      : draftValues;
    let active = true;
    employeeDraft("put", draftKey, { form: draftForm, step, updatedAt: Date.now() }).catch(() => {
      if (active) setDraftStatus("Draft could not be saved in this browser. Keep this page open to avoid losing changes.");
    });
    return () => { active = false; };
  }, [form, step, draftKey, draftReady, isEditMode]);
  const employeesPath = user?.role === "superadmin" ? "/admin/employees" : "/hr/employees";

  useEffect(() => {
    if (!isEditMode || !employeeId || !draftKey) return;
    let active = true;
    setEditLoading(true);
    setEditLoadError(false);
    setLoadedDraftKey(null);
    draftFinished.current = false;
    shareEmployeeEditRequest(`employee:${employeeId}`, () => hrApi.getEmployee(employeeId)).then(async (response) => {
      if (!active) return;
      const data = response.data?.data || {};
      const scheduledReviews = (data.salaryReviewHistory || [])
        .filter((review) => review.status === "scheduled")
        .slice()
        .sort((left, right) => String(left.effectiveDate).slice(0, 10).localeCompare(String(right.effectiveDate).slice(0, 10)))
        .map((review) => ({
          _id: review._id,
          effectiveDate: String(review.effectiveDate || "").slice(0, 10),
          incrementAmount: String(review.incrementAmount ?? ""),
          nextIncrementDate: String(review.nextIncrementDate || "").slice(0, 10),
          reason: review.reason || "",
        }));
      const storedNameParts = String(data.name || "").trim().split(/\s+/).filter(Boolean);
      setExistingDocuments(data.documents || {});
      originalSalaryReviews.current = scheduledReviews.map((review) => ({ ...review }));
      const loadedForm = { ...initialForm, ...data, password: "", photo: null, documents: {},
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
        teamLead: data.reportingManagerUser ? `hr:${data.reportingManagerUser._id || data.reportingManagerUser}` : data.teamLead?._id || data.teamLead || "",
        bondEndDate: dateInputValue(data.employeeRecords?.current?.bondEndDate || data.bondEndDate),
        bondPeriodDuration: data.employeeRecords?.current?.bondPeriodDuration || data.bondPeriodDuration || "",
        qualifications: (data.qualifications || []).map((item) => ({ ...item, id: item.id || crypto.randomUUID(), documents: item.documents || {} })),
        previousEmployments: (data.previousEmployments || []).map((item, index, items) => ({ ...item, joiningDate: dateInputValue(item.joiningDate), leavingDate: dateInputValue(item.leavingDate), id: item.id || crypto.randomUUID(), documents: item.documents || {}, isLastCompany: items.some((entry) => entry.isLastCompany) ? Boolean(item.isLastCompany) : index === items.length - 1 })),
        bondDocumentCheque: Boolean(data.chequeNumber || data.chequeAccountNumber || data.chequeAmount || data.chequeDate),
        permanentAddress: data.permanentAddress || initialForm.permanentAddress,
        alternateAddress: data.alternateAddress || initialForm.alternateAddress,
      };
      editDraftBase.current = loadedForm;
      let draft;
      try {
        draft = await employeeDraft("get", draftKey);
        if (active) setDraftStatus(draft ? "Unsaved changes restored. Update Employee to save them." : "Unsaved changes save automatically in this browser. Update Employee to save them.");
      } catch {
        if (active) setDraftStatus("Browser draft storage is unavailable. Update Employee before refreshing.");
      }
      if (!active) return;
      setForm({ ...loadedForm, ...draft?.form, password: "" });
      setStep(Number.isInteger(draft?.step) ? Math.min(7, Math.max(1, draft.step)) : 1);
      setLoadedDraftKey(draftKey);
    }).catch(() => { if (active) { setEditLoadError(true); toast.error("Unable to load employee for editing"); } }).finally(() => { if (active) setEditLoading(false); });
    return () => { active = false; };
  }, [employeeId, isEditMode, draftKey, toast]);
  const departmentOptions = useMemo(() => [...new Set(
    departments.map((department) => String(department.name || "").trim()).filter(Boolean)
  )].sort(), [departments]);
  const teamLeadOptions = useMemo(() => reportingManagerOptions.length ? reportingManagerOptions : employeeOptions.filter((item) => item.workRole === "teamlead" || item.user?.role === "teamlead"), [employeeOptions, reportingManagerOptions]);

  useEffect(() => {
    if (user?.role !== "hr" && user?.role !== "superadmin") return;
    let active = true;
    shareEmployeeEditRequest("employee-edit-options", () => hrApi.getEmployeeEditOptions())
      .then((response) => {
        if (!active) return;
        const options = response.data.data || {};
        const managers = options.reportingManagers || [];
        setDepartments(options.departments || []);
        setMasterOptions((current) => Object.fromEntries(Object.keys(current).map((key) => [
          key,
          Array.isArray(options.masterOptions?.[key]) ? options.masterOptions[key].map((item) => item.name || item) : current[key],
        ])));
        setEmployeeOptions(managers);
        setReportingManagerOptions(managers);
      })
      .catch(() => setDepartments([]));
    return () => { active = false; };
  }, [user?.role]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    if (["email", "firstName", "middleName", "lastName"].includes(name)) {
      setEmailVerified("");
    }
    if (["firstName", "lastName"].includes(name)) {
      setFieldErrors((current) => ({ ...current, [name]: value.trim() ? "" : `${name === "firstName" ? "First" : "Last"} name is required` }));
    }
    if (["bankAccountNumber"].includes(name) && !/^\d{0,18}$/.test(value)) return;
    if (name === "bankIfscCode" && !/^[a-zA-Z0-9]{0,11}$/.test(value)) return;
    if (["bankHolderName", "bankName"].includes(name) && !/^[a-zA-Z .'-]*$/.test(value)) return;
    if (name === "email") {
      const email = value.toLowerCase().trim();
      setForm(current => ({ ...current, email }));
      setFieldErrors((current) => ({ ...current, email: email && !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(email) ? "Enter a valid email address, e.g. name@gmail.com" : "" }));
      return;
    }
    if (["mobile", "altMobile", "emergencyNumber"].includes(name)) {
      if (!/^\d{0,10}$/.test(value)) return;
      setFieldErrors((current) => ({ ...current, [name]: "" }));
    }
    if (["firstName", "middleName", "lastName", "fatherOrHusbandName"].includes(name)) {
      const titleCased = value.trimStart().replace(/(^|\s)([a-z])/g, (_, separator, letter) => `${separator}${letter.toUpperCase()}`);
      setForm((current) => {
        const next = { ...current, [name]: titleCased };
        if (["firstName", "middleName", "lastName"].includes(name) && !String(current.bankHolderName || "").trim()) {
          next.bankHolderName = [next.firstName, next.middleName, next.lastName].filter(Boolean).join(" ");
        }
        return next;
      });
      return;
    }
    setForm((current) => ({ ...current, [name]: value }));
  };
  const validateMobileField = (name, value) => {
    const labels = { mobile: "Mobile number", altMobile: "Alternate mobile", emergencyNumber: "Emergency contact" };
    if (!value && name !== "mobile") return "";
    if (!value) return "Mobile number is required";
    return /^[6-9]\d{9}$/.test(value) ? "" : `${labels[name]} must be 10 digits and start with 6, 7, 8 or 9`;
  };
  const validateBankDetails = () => {
    const errors = {};
    if (form.bankHolderName && !/^[a-zA-Z][a-zA-Z .'-]{1,99}$/.test(form.bankHolderName.trim())) errors.bankHolderName = "Enter a valid name";
    if (form.bankName && !/^[a-zA-Z][a-zA-Z .'-]{1,99}$/.test(form.bankName.trim())) errors.bankName = "Enter a valid bank name";
    if (form.bankAccountNumber && !/^\d{6,18}$/.test(form.bankAccountNumber)) errors.bankAccountNumber = "Account number must be 6-18 digits";
    if (form.bankIfscCode && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.bankIfscCode.toUpperCase())) errors.bankIfscCode = "Enter a valid IFSC code";
    return errors;
  };
  const validateBirthDates = () => {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const errors = {};
    if (form.dob && form.dob > today) errors.dob = "Date of birth must be in the past";
    if (form.celebrateDob && form.celebrateDob > today) errors.celebrateDob = "Birthday must be today or a past date";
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
  const handleSelect = (name) => (value) => setForm((current) => ({ ...current, [name]: value, ...(name === "experienceType" && ["Experienced", "Intern"].includes(value) && !current.previousEmployments.length ? { previousEmployments: [newEmployment(true)] } : {}) }));
  const handleBondPeriodSelect = (value) => setForm((current) => ({ ...current, bondPeriodDuration: value, bondEndDate: value ? bondEndDateFromDuration(current.dateOfJoining, value) : "" }));
  useEffect(() => {
    const fullName = [form.firstName, form.middleName, form.lastName].filter(Boolean).join(" ").trim();
    if (fullName && String(form.bankHolderName || "").trim() !== fullName) setForm((current) => ({ ...current, bankHolderName: fullName }));
  }, [form.firstName, form.middleName, form.lastName, form.bankHolderName]);
  const addQualification = () => setForm((current) => ({ ...current, qualifications: [...current.qualifications, { id: crypto.randomUUID(), level: "", course: "", institute: "", passingYear: "", percentage: "", documents: {} }] }));
  const updateQualification = (index, key, value) => setForm((current) => ({ ...current, qualifications: current.qualifications.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value, ...(key === "level" && !qualificationHasSpecialization(value) ? { course: "" } : {}) } : item) }));

  const validateAddress = (address = {}) => {
    const errors = {};
    if (!String(address.street || "").trim()) errors.street = "Address is required";
    if (!String(address.city || "").trim()) errors.city = "City is required";
    if (!String(address.state || "").trim()) errors.state = "State is required";
    if (!String(address.country || "").trim()) errors.country = "Country is required";
    if (!/^\d{6}$/.test(String(address.pincode || ""))) errors.pincode = "Enter a valid 6-digit pincode";
    return errors;
  };
  const handleNamedAddressChange = (addressKey) => (event) => {
    const { name, value } = event.target;
    if (name === "pincode" && !/^\d{0,6}$/.test(value)) return;
    setForm((current) => {
      const nextAddress = { ...current[addressKey], [name]: value };
      setAddressErrors((errors) => ({ ...errors, [addressKey]: { ...errors[addressKey], [name]: validateAddress(nextAddress)[name] || "" } }));
      return { ...current, [addressKey]: nextAddress };
    });
  };
  const handleChecklist = (group, key, value) => setForm((current) => ({ ...current, [group]: { ...current[group], [key]: value } }));

  const fileToPayload = async (file) => {
    if (!file) return null;
    if (file.size > MAX_UPLOAD_SIZE) {
      toast.error(`${file.name || "This file"} is too large. Maximum allowed size is 5 MB.`);
      return null;
    }
    const dataUri = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
    return { dataUri, name: file.name, type: file.type };
  };
  const removeDocument = (key) => {
    documentReadVersions.current[key] = (documentReadVersions.current[key] || 0) + 1;
    closeDocumentPreview();
    setForm(current => {
      const documents = { ...current.documents };
      delete documents[key];
      return { ...current, documents, ...(key === "photo" ? { photo: null } : {}), removedDocuments: savedDocuments[key]?.url ? [...new Set([...(current.removedDocuments || []), key])] : current.removedDocuments || [] };
    });
    setUploadErrors(current => ({ ...current, [key]: "" }));
  };
  const handleProof = async (key, file) => {
    if (!file) return;
    const readVersion = documentReadVersions.current[key] = (documentReadVersions.current[key] || 0) + 1;
    if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type)) {
      toast.error("Upload documents as PDF, JPG, PNG or WEBP files.");
      return;
    }
    if (["aadhaarCard", "panCard", "bloodGroupProof"].includes(key) && !(await validateWhiteBackgroundDocument(file))) {
      toast.error("Use a clear scan with a white or light background, or upload the full-page PDF.");
      return;
    }
    if (key === "aadhaarCard" && !(await validateAadhaarLetterFormat(file))) {
      toast.error("Upload the full-page Aadhaar letter image in portrait format, or upload its PDF.");
      return;
    }
    try { const payload = await fileToPayload(file); if (!payload || readVersion !== documentReadVersions.current[key]) return; setForm((current) => ({ ...current, documents: { ...current.documents, [key]: payload }, removedDocuments: (current.removedDocuments || []).filter(field => field !== key) })); }
    catch { toast.error("Unable to read the selected file"); }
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
      setForm((current) => ({ ...current, qualifications: current.qualifications.map((item) => item.id === qualificationId ? { ...item, documents: { ...item.documents, marksheet: payload } } : item) }));
    } catch { toast.error("Unable to read the selected marksheet"); }
  };
  const handlePhoto = async (file) => {
    if (!file) return;
    if (file.size > MAX_UPLOAD_SIZE) { toast.error("Employee photo must be 5 MB or smaller."); return; }
    try {
      if (!(await hasWhitePhotoBackground(file))) { toast.error("Employee photo must have a white background."); return; }
      const payload = await fileToPayload(file);
      if (payload) setForm((current) => ({ ...current, photo: payload, removedDocuments: (current.removedDocuments || []).filter(key => key !== "photo") }));
    } catch {
      toast.error("Unable to read the selected photo");
    }
  };
  const handleEmploymentFiles = async (companyId, key, files) => {
    const selected = Array.from(files || []);
    if (!selected.length) return;
    if (selected.length > 1 && key !== "salarySlips") { toast.error("Select one file per document. Salary slips can be uploaded as one or multiple PDFs."); return; }
    if (selected.some((file) => file.size > MAX_UPLOAD_SIZE || !["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type))) { toast.error("Company documents must be JPG, PNG, WEBP or PDF and 5 MB or smaller."); return; }
    if ((key === "salarySlips" || key === "bankStatement") && selected.some((file) => file.type !== "application/pdf")) { toast.error("Upload the last 3 months as one PDF for this document."); return; }
    try {
      const payloads = await Promise.all(selected.map(fileToPayload));
      setForm((current) => ({ ...current, previousEmployments: current.previousEmployments.map((item) => item.id === companyId ? { ...item, documents: { ...item.documents, [key]: key === "salarySlips" ? payloads : payloads[0] } } : item) }));
    } catch { toast.error("Unable to read company documents."); }
  };
  const ensureOfficialEmailAvailable = async (email) => {
    if (isEditMode || !email) return email;
    let candidate = email;
    const first = String(form.firstName || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const last = String(form.lastName || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const dottedBase = first && last ? `${first}.${last}` : email.split("@")[0];
    for (let suffix = 0; suffix < 20; suffix += 1) {
      const response = await hrApi.getEmployees({ search: candidate, page: 1, limit: 5, view: "list" });
      const matches = response.data?.data || [];
      if (!matches.some((employee) => String(employee.email || "").toLowerCase() === candidate.toLowerCase())) return candidate;
      candidate = `${dottedBase}${suffix > 0 ? `.${suffix + 1}` : ""}@conative.in`;
    }
    throw new Error("Unable to generate a unique official email. Enter one manually.");
  };
  const nextStep = async (event) => {
    event?.preventDefault();
    if (step === 1) {
      // Accept a full name pasted into First Name when Last Name is still empty.
      // The API and the rest of this form use separate name parts.
      const firstNameParts = String(form.firstName || "").trim().split(/\s+/).filter(Boolean);
      const nameForm = !String(form.lastName || "").trim() && firstNameParts.length > 1
        ? { ...form, firstName: firstNameParts.slice(0, -1).join(" "), lastName: firstNameParts[firstNameParts.length - 1] }
        : form;
      if (nameForm !== form) {
        setForm((current) => ({ ...current, firstName: nameForm.firstName, lastName: nameForm.lastName }));
      }
      const birthErrors = validateBirthDates();
      setFieldErrors((current) => ({ ...current, ...birthErrors }));
      if (Object.keys(birthErrors).length) { toast.error(Object.values(birthErrors)[0]); scrollToFirstError(); return; }
      if (!isEditMode) {
        const first = String(nameForm.firstName || "").toLowerCase().replace(/[^a-z0-9]/g, "");
        const last = String(nameForm.lastName || "").toLowerCase().replace(/[^a-z0-9]/g, "");
        const normalizedGeneratedEmail = first && last ? `${first}${last}@conative.in` : "";
        const candidateEmail = String(form.email || normalizedGeneratedEmail || "").trim().toLowerCase();
        if (emailVerified !== candidateEmail) {
          setEmailChecking(true);
          try {
            const availableEmail = await ensureOfficialEmailAvailable(candidateEmail);
            setForm((current) => ({ ...current, email: availableEmail }));
            setEmailVerified(availableEmail.toLowerCase());
          } catch (error) { toast.error(error.response?.data?.message || error.message || "Unable to verify official email"); return; }
          finally { setEmailChecking(false); }
        }
      }
      const mobileErrors = Object.fromEntries(["mobile", "altMobile", "emergencyNumber"].map((name) => [name, validateMobileField(name, form[name])]));
      setFieldErrors((current) => ({ ...current, ...mobileErrors }));
      if (Object.values(mobileErrors).some(Boolean)) { toast.error("Please correct the highlighted mobile numbers"); scrollToFirstError(); return; }
      const first = String(nameForm.firstName || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const last = String(nameForm.lastName || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const normalizedGeneratedEmail = first && last ? `${first}${last}@conative.in` : "";
      const officialEmail = (isEditMode ? form.email : (form.email || normalizedGeneratedEmail)).trim();
      const emailError = !officialEmail ? "Official email cannot be generated until first and last name are entered" : !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(officialEmail) ? "Enter a valid official email address" : "";
      setFieldErrors((current) => ({ ...current, email: emailError }));
      const nameErrors = { firstName: nameForm.firstName.trim() ? "" : "First name is required", lastName: nameForm.lastName.trim() ? "" : "Last name is required" };
      setFieldErrors((current) => ({ ...current, ...nameErrors }));
      if (Object.values(nameErrors).some(Boolean) || emailError) { toast.error(Object.values(nameErrors).find(Boolean) || emailError); scrollToFirstError(); return; }
    }
    if (step === 2) {
      const error = experienceError(form);
      if (error) { toast.error(error); return; }
    }
    if (step === 2 && (!form.dateOfJoining || !form.department || !form.designation || !form.employeeType)) { toast.error("Complete joining date, department, designation and employee type before continuing"); return; }
    if (step === 2 && form.salary !== "" && (Number.isNaN(Number(form.salary)) || Number(form.salary) < 0)) { toast.error("Enter a valid salary"); return; }
    if (step === 2) {
      const fullName = [form.firstName, form.middleName, form.lastName].map((value) => String(value || "").trim()).filter(Boolean).join(" ");
      if (fullName) setForm((current) => ({ ...current, bankHolderName: fullName }));
    }
    if (step === 3) {
      const bankErrors = validateBankDetails();
      if (Object.keys(bankErrors).length) { toast.error(Object.values(bankErrors)[0]); scrollToFirstError(); return; }
    }
    if (step === 4) {
      const permanentErrors = validateAddress(form.permanentAddress);
      const alternateErrors = validateAddress(form.alternateAddress);
      setAddressErrors({ permanentAddress: permanentErrors, alternateAddress: alternateErrors });
      if (Object.keys(permanentErrors).length || Object.keys(alternateErrors).length) { toast.error("Complete both addresses with a valid 6-digit pincode"); scrollToFirstError(); return; }
    }
    setStep((value) => Math.min(7, value + 1));
  };

  const validateEditedSalaryReviews = () => {
    const reviews = (form.initialSalaryReviews || []).map((review) => ({ ...review }));
    if (!reviews.length) return [];
    const sorted = reviews.slice().sort((left, right) => (left.effectiveDate || "").localeCompare(right.effectiveDate || ""));
    let plannedSalary = Number(form.salary);
    if (!Number.isFinite(plannedSalary) || plannedSalary < 0) throw new Error("Enter a valid current salary before saving increments.");
    let previousDate = "";
    for (const review of sorted) {
      const amount = Number(review.incrementAmount);
      const label = `Increment ${reviews.indexOf(review) + 1}`;
      if (!Number.isFinite(amount) || amount <= 0) throw new Error(`${label}: enter an Increment Amount greater than zero.`);
      if (!review.nextIncrementDate) throw new Error(`${label}: select a Next Review Date.`);
      if (!review.reason?.trim()) throw new Error(`${label}: enter Review remarks.`);
      if (review.reason.length > 1000) throw new Error(`${label}: Review remarks must be at most 1000 characters.`);
      if (previousDate && review.effectiveDate <= previousDate) throw new Error("Schedule salary increments in increasing date order.");
      previousDate = review.effectiveDate;
    }
    return sorted;
  };

  const saveEditedSalaryReviews = async (sorted) => {
    if (!sorted.length) return;
    let plannedSalary = Number(form.salary);
    for (const review of sorted) {
      const amount = Number(review.incrementAmount);
      if (review._id) {
        await hrApi.updateSalaryIncrement(employeeId, review._id, {
          effectiveDate: review.effectiveDate,
          newSalary: plannedSalary + amount,
          nextIncrementDate: review.nextIncrementDate,
          reason: review.reason.trim(),
        });
      } else {
        const response = await hrApi.addSalaryIncrement(employeeId, {
          useCurrentDate: review.useCurrentDate === true,
          effectiveDate: review.effectiveDate,
          incrementAmount: amount,
          nextIncrementDate: review.nextIncrementDate,
          reason: review.reason.trim(),
        });
        const incrementId = response.data?.incrementId;
        if (incrementId) {
          review._id = incrementId;
          setForm((current) => ({ ...current, initialSalaryReviews: current.initialSalaryReviews.map((item) => item._clientId === review._clientId ? { ...item, _id: incrementId, _clientId: undefined } : item) }));
        }
      }
      plannedSalary += amount;
    }
    const refreshed = await hrApi.getEmployee(employeeId);
    const savedReviews = (refreshed.data?.data?.salaryReviewHistory || [])
      .filter((review) => review.status === "scheduled")
      .slice()
      .sort((left, right) => String(left.effectiveDate).slice(0, 10).localeCompare(String(right.effectiveDate).slice(0, 10)))
      .map((review) => ({ _id: review._id, effectiveDate: String(review.effectiveDate || "").slice(0, 10), incrementAmount: String(review.incrementAmount ?? ""), nextIncrementDate: String(review.nextIncrementDate || "").slice(0, 10), reason: review.reason || "" }));
    originalSalaryReviews.current = savedReviews.map((review) => ({ ...review }));
    setForm((current) => ({ ...current, initialSalaryReviews: savedReviews }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (step !== 7 || saving) return;
    if (!event.currentTarget.form?.reportValidity()) return;
    if (!form.firstName.trim() || !form.lastName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setFieldErrors((current) => ({ ...current, firstName: form.firstName.trim() ? "" : "First name is required", lastName: form.lastName.trim() ? "" : "Last name is required" }));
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
    if (Object.keys(bankErrors).length) { setStep(3); toast.error(Object.values(bankErrors)[0]); return; }
    const permanentErrors = validateAddress(form.permanentAddress);
    const alternateErrors = validateAddress(form.alternateAddress);
    if (Object.keys(permanentErrors).length || Object.keys(alternateErrors).length) {
      setAddressErrors({ permanentAddress: permanentErrors, alternateAddress: alternateErrors });
      setStep(4);
      toast.error("Complete both addresses with a valid 6-digit pincode");
      return;
    }
    const birthErrors = validateBirthDates();
    if (Object.keys(birthErrors).length) { setFieldErrors((current) => ({ ...current, ...birthErrors })); setStep(1); toast.error(Object.values(birthErrors)[0]); return; }
    if (!isEditMode && !useDefaultPassword && !form.password) {
      setStep(1);
      toast.error("Please enter the temporary password before adding the employee.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(form.mobile) || (form.altMobile && !/^[6-9]\d{9}$/.test(form.altMobile)) || (form.emergencyNumber && !/^[6-9]\d{9}$/.test(form.emergencyNumber))) {
      setStep(1);
      toast.error("Please enter valid Indian mobile numbers.");
      return;
    }
    const error = experienceError(form);
    if (error) { setStep(2); toast.error(error); return; }
    let validatedReviews = [];
    if (isEditMode) {
      try { validatedReviews = validateEditedSalaryReviews(); }
      catch (error) { setStep(2); toast.error(error.message); return; }
    }
    setSaving(true);
    let profileSaved = false;
    try {
      const payload = {
        ...form,
        email: form.email || generatedOfficialEmail,
        personalEmail: form.personalEmail,
        initialSalaryReviews: form.initialSalaryReviews || [],
        ...(canEditEmployeeId && isEditMode ? { employeeId: form.employeeId, hrFileNo: form.hrFileNo } : { employeeId: undefined, hrFileNo: undefined }),
        ...(!isEditMode ? { bondEndDate: undefined } : {}),
        useDefaultPassword: !isEditMode && useDefaultPassword,
        password: useDefaultPassword ? "" : form.password,
        salaryOnHold: Boolean(form.salaryOnHold),
        ...(isEditMode ? { employeeRecords: { current: { bondEndDate: form.bondEndDate, bondPeriodDuration: form.bondPeriodDuration } } } : {}),
        previousEmployments: ["Experienced", "Intern"].includes(form.experienceType) ? form.previousEmployments : [],
        totalExperienceYears: ["Experienced", "Intern"].includes(form.experienceType) ? form.totalExperienceYears : 0,
        salarySlips: [],
        documents: Object.fromEntries(employeeCreateDocumentFields.filter(([key]) => form.documents[key]).map(([key]) => [key, form.documents[key]])),
        chequeBankName: form.bankName,
        name: `${form.firstName.trim()} ${form.middleName.trim()} ${form.lastName.trim()}`.replace(/\s+/g, " ").trim(),
      };
      const updateRequests = isEditMode ? employeeUpdateRequests(payload) : null;
      const sizeErrors = updateRequests ? updateRequests.errors : employeeUploadErrors(payload);
      setUploadErrors(sizeErrors);
      if (Object.keys(sizeErrors).length) {
        const uploadErrorKeys = Object.keys(sizeErrors);
        const uploadStep = uploadErrorKeys.some((key) => key.startsWith("qualification-marksheet-") || key === "bondDocument") ? 2
          : uploadErrorKeys.includes("passbook") ? 3
            : uploadErrorKeys.includes("addressProof") ? 4 : 5;
        setStep(uploadStep);
        toast.error("A document exceeds the 5 MB per-file limit. Check the marked file.");
        return;
      }
      if (isEditMode) {
        await hrApi.updateEmployee(employeeId, updateRequests.profilePayload);
        invalidateEmployeesCache();
        profileSaved = true;
        await saveEditedSalaryReviews(validatedReviews);
        for (const body of updateRequests.documentPayloads) {
          await hrApi.updateEmployeeDocuments(employeeId, body);
        }
      } else await createEmployee(payload);
      draftFinished.current = true;
      try { await employeeDraft("delete", draftKey); }
      catch { toast.warning("Employee saved, but the browser draft could not be cleared."); }
      toast.success(isEditMode ? "Employee updated successfully" : "Employee added successfully");
      navigate(employeesPath, { replace: true });
    } catch (error) {
      toast.error(profileSaved ? `Employee details saved, but a salary increment or document could not be saved: ${error.response?.data?.message || error.message}` : error.response?.status === 413 ? "Uploads exceed the server request limit. Compress the selected files and try again." : error.response?.data?.message || error.message || "Unable to save employee. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  if (user?.role !== "hr" && user?.role !== "superadmin") {
    return <Navigate to={employeesPath} replace />;
  }

  if (isEditMode && accessLoading) return <CommonLoader text="Checking employee edit access…" compact />;

  if (isEditMode && !canEditEmployee) {
    return <Navigate to={employeesPath} replace />;
  }

  if (isEditMode && editLoadError) return <div role="alert" className="p-4">Unable to load employee for editing. Refresh to retry.</div>;

  if ((!draftReady && draftKey) || editLoading) return <CommonLoader text="Loading employee details…" />;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 p-2 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">{isEditMode ? "Edit Employee" : "Add Employee"}</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{isEditMode ? "Update employee details step by step." : "Create an employee profile and login access."}</p>
        </div>
        <Button variant="secondary" text="Back to Employees" onClick={() => navigate(employeesPath)} />
      </div>

      <p role="status" className="text-xs text-gray-500 dark:text-gray-400">{draftKey ? draftStatus : "Draft saving requires a signed-in account."} {!isEditMode && "Temporary passwords are not stored."}</p>
      <div className="flex gap-1 overflow-x-auto rounded-xl border border-gray-100 bg-white p-2 dark:border-gray-800 dark:bg-gray-900">
        {["Basic details", "Employment", "Bank details", "Addresses", "Documents", "Checklists", "Review"].map((label, index) => (
          <button type="button" key={label} onClick={() => setStep(index + 1)} className={`min-w-[125px] flex-1 rounded-lg border px-3 py-3 text-xs font-semibold transition ${step === index + 1 ? "border-[#f84525] bg-[#fff1ed] text-[#f84525]" : "border-gray-200 bg-white text-gray-600 hover:bg-[#fff1ed] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"}`}>
            <span className={`mx-auto mb-1 flex h-7 w-7 items-center justify-center rounded-full ${step === index + 1 ? "bg-[#f84525] text-white" : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"}`}>{index + 1}</span>{label}
          </button>
        ))}
      </div>

      {Boolean(form.removedDocuments?.length) && <div className="rounded border border-orange-200 bg-orange-50 p-3 text-sm">Documents marked for removal. Click Update Employee to save.
        {form.removedDocuments.map(key => <span key={key} className="ml-3 inline-flex items-center gap-2">{key === "photo" ? "Employee Photo" : employeeCreateDocumentFields.find(([field]) => field === key)?.[1] || key}<button type="button" className="underline" onClick={() => setForm(current => ({ ...current, removedDocuments: current.removedDocuments.filter(field => field !== key) }))}>Undo</button></span>)}
      </div>}
      <form onSubmit={(event) => event.preventDefault()} autoComplete="off" className="grid grid-cols-1 items-start gap-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 md:grid-cols-3">
        {step === 1 ? (
          <>
            <div className="md:col-span-3 flex items-center gap-4 text-lg font-semibold"><span>Personal information</span><span aria-hidden="true" className="h-0.5 flex-1 bg-gray-300 dark:bg-gray-600" /></div>
            <InputField label="First Name" name="firstName" value={form.firstName} onChange={handleChange} error={fieldErrors.firstName} required />
            <InputField label="Middle Name" name="middleName" value={form.middleName} onChange={handleChange} />
            <InputField label="Last Name" name="lastName" value={form.lastName} onChange={handleChange} error={fieldErrors.lastName} required />
            <InputField label="Father / Husband Name" name="fatherOrHusbandName" value={form.fatherOrHusbandName} onChange={handleChange} />
            <CustomDropdown label="Gender" value={form.gender} onChange={handleSelect("gender")} options={masterOptions.gender.length ? masterOptions.gender : ["Male", "Female", "Other"]} />
            <div>
              <CustomDropdown label="Blood Group" value={form.bloodGroup} onChange={handleSelect("bloodGroup")} options={masterOptions.bloodGroup.length ? masterOptions.bloodGroup : ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]} />
            </div>
            <CalendarPicker label="Date of Birth / Birthday" mode="date" value={form.dob} error={fieldErrors.dob} onChange={(value) => setForm((current) => ({ ...current, dob: value, celebrateDob: current.celebrateDob === current.dob ? value : current.celebrateDob }))} />
            <CalendarPicker label="Celebrate DOB" error={fieldErrors.celebrateDob} labelAddon={<label className="inline-flex items-center gap-1 text-xs font-normal"><input type="checkbox" checked={Boolean(form.dob && form.celebrateDob === form.dob)} onChange={(event) => setForm((current) => ({ ...current, celebrateDob: event.target.checked ? current.dob : "" }))} /> Same as DOB</label>} mode="date" value={form.celebrateDob} onChange={(value) => setForm((current) => ({ ...current, celebrateDob: value }))} />
            <div className="md:col-span-3 grid gap-3 border-t border-gray-200 pt-4 sm:grid-cols-3">
              {[['aadhaarCard', 'Aadhaar Card'], ['panCard', 'PAN Card'], ['bloodGroupProof', 'Blood Group Proof']].map(([key, label]) => { const file = form.documents[key] || existingDocuments[key]; const url = form.documents[key]?.dataUri || existingDocuments[key]?.url; const type = form.documents[key]?.type || existingDocuments[key]?.resource_type || existingDocuments[key]?.format; return <FileUploadField onRemove={() => removeDocument(key)} key={key} label={label} name={key} accept=".pdf,.jpg,.jpeg,.png,.webp" hint="JPG, PNG, WEBP or PDF · up to 5 MB" fileName={file?.name || (existingDocuments[key]?.url ? "Uploaded document" : "")} selectedPreviewUrl={url} previewType={type === "raw" || type === "pdf" || type === "application/pdf" ? "pdf" : type?.startsWith("image/") || type === "image" ? "image" : undefined} onPreviewCurrent={url && canViewEmployeeDocuments ? () => previewEmployeeDocument(url, label, type) : undefined} onDownloadCurrent={existingDocuments[key]?.url && canDownloadEmployeeDocuments ? () => downloadEmployeeDocument(existingDocuments[key].url, label) : undefined} onChange={(event) => handleProof(key, event.target.files?.[0])} />; })}
            </div>
            <div className="md:col-span-3 flex items-center gap-4 pt-3 text-lg font-semibold"><span>Contact details</span><span aria-hidden="true" className="h-0.5 flex-1 bg-gray-300 dark:bg-gray-600" /></div>
            <InputField label="Personal Email" name="personalEmail" type="email" value={form.personalEmail} onChange={handleChange} error={fieldErrors.personalEmail} />
            <InputField label="Official Email (login)" labelAddon={emailChecking ? <span className="inline-flex items-center gap-1 text-xs font-normal text-[#f84525]"><span className="h-3 w-3 animate-spin rounded-full border-2 border-[#f84525] border-t-transparent" /> Checking…</span> : emailVerified && emailVerified === String(form.email || generatedOfficialEmail || "").toLowerCase() ? <span className="text-xs font-semibold text-emerald-600">✓ Verified</span> : null} name="email" type="email" value={form.email || generatedOfficialEmail} onChange={handleChange} required />
            <InputField label="Mobile" name="mobile" type="tel" prefix="+91" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10-digit mobile number" value={form.mobile} onChange={handleChange} onBlur={handleMobileBlur} error={fieldErrors.mobile} required />
            <InputField label="Alternate Mobile" name="altMobile" type="tel" prefix="+91" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10-digit mobile number" value={form.altMobile} onChange={handleChange} onBlur={handleMobileBlur} error={fieldErrors.altMobile} />
            <InputField label="Emergency Contact Number" name="emergencyNumber" type="tel" prefix="+91" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10-digit mobile number" value={form.emergencyNumber} onChange={handleChange} onBlur={handleMobileBlur} error={fieldErrors.emergencyNumber} />
            <div className="md:col-span-3 flex items-center gap-4 pt-3 text-lg font-semibold"><span>Login and identity</span><span aria-hidden="true" className="h-0.5 flex-1 bg-gray-300 dark:bg-gray-600" /></div>
            {isEditMode && canEditEmployeeId && <><InputField label="Employee ID" name="employeeId" value={form.employeeId || ""} onChange={handleChange} required /><InputField label="HR File Number" name="hrFileNo" value={form.hrFileNo || ""} onChange={handleChange} required /></>}
            {!isEditMode && <div className="md:col-span-3"><Checkbox label="Use temporary password" checked={useDefaultPassword} disabled={!defaultPasswordConfigured} onChange={checked => { setUseDefaultPassword(checked); setForm(current => ({ ...current, password: '' })); }} description={defaultPasswordConfigured ? 'Applies only to this new employee. You can also enter a custom password.' : 'Ask Admin to configure a default password in Settings, or enter a custom password.'} /></div>}
            {!isEditMode && !useDefaultPassword && <InputField label="Temporary Password" name="password" type="password" passwordToggle value={form.password} onChange={handleChange} required autoComplete="new-password" />}
          </>
        ) : null}

        {step === 2 ? (
          <>
            <CalendarPicker label="Joining Date" mode="date" value={form.dateOfJoining} onChange={(value) => setForm((current) => ({ ...current, dateOfJoining: value, ...(current.bondPeriodDuration ? { bondEndDate: bondEndDateFromDuration(value, current.bondPeriodDuration) } : {}) }))} />
            <CustomDropdown label="Department" value={form.department} onChange={handleSelect("department")} options={departmentOptions} searchable portalMenu />
            <CustomDropdown label="Designation" value={form.designation} onChange={handleSelect("designation")} options={(masterOptions.designation || []).filter((item) => !item.department || item.department === form.department).map((item) => item.name || item)} searchable portalMenu />
            <CustomDropdown label="Employee Type" value={form.employeeType} onChange={handleSelect("employeeType")} options={masterOptions.employeeType.length ? masterOptions.employeeType : ["Permanent", "Probation", "Intern", "Trainee"]} />
            <CustomDropdown label="Probation Period" value={form.trainingPeriod} onChange={handleSelect("trainingPeriod")} options={masterOptions.trainingPeriod.length ? masterOptions.trainingPeriod : ["1 Month", "3 Months", "6 Months"]} />
            {isEditMode && <div className="md:col-span-3 grid grid-cols-1 items-end gap-4 md:grid-cols-3">
              <CustomDropdown label="Attendance Mode" value={form.attendanceMode} onChange={handleSelect("attendanceMode")} options={[{ value: "office", label: "Office" }, { value: "work_from_home", label: "Work From Home" }]} />
              <CustomDropdown label="Reporting Manager" value={form.teamLead} placeholder="No Reporting Manager" searchable portalMenu onChange={(value) => { const selectedManager = teamLeadOptions.find((item) => item._id === value); setForm((current) => ({ ...current, teamLead: value, reportingManager: selectedManager ? selectedManager.employeeId || selectedManager.name : "" })); }} options={teamLeadOptions.map((manager) => ({ value: manager._id, label: manager.role === "HR" ? `${manager.name} — HR` : `${manager.employeeId || "-"} - ${manager.name}` }))} />
              <InputField label="Salary" name="salary" value={form.salary} onChange={handleChange} />
              <CalendarPicker label="Resignation Date" mode="date" value={form.resignationDate} onChange={(value) => setForm((current) => ({ ...current, resignationDate: value }))} />
              <CalendarPicker label="Leaving Date" mode="date" value={form.leavingDate} onChange={(value) => setForm((current) => ({ ...current, leavingDate: value }))} />
              <label className="flex h-[42px] items-center gap-2 rounded-md border border-gray-200 px-3 text-sm text-gray-700 dark:border-gray-700 dark:text-gray-200"><input type="checkbox" checked={Boolean(form.salaryOnHold)} onChange={(event) => setForm((current) => ({ ...current, salaryOnHold: event.target.checked }))} /> Salary on hold</label>
              <CalendarPicker label="Bond End Date" mode="date" value={form.bondEndDate} disabled={Boolean(form.bondPeriodDuration)} onChange={(value) => setForm((current) => ({ ...current, bondEndDate: value }))} />
              <CustomDropdown label="Bond Period Duration" value={form.bondPeriodDuration} onChange={handleBondPeriodSelect} options={masterOptions.bondPeriod.length ? masterOptions.bondPeriod : ["15 Days", "1 Month", "2 Months", "3 Months", "6 Months"]} searchable portalMenu />
            </div>}
            {!isEditMode && <div className="md:col-span-3 grid grid-cols-1 items-end gap-4 md:grid-cols-3">
              <CustomDropdown label="Attendance Mode" value={form.attendanceMode} onChange={handleSelect("attendanceMode")} options={[{ value: "office", label: "Office" }, { value: "work_from_home", label: "Work From Home" }]} />
              <CustomDropdown label="Reporting Manager" value={form.teamLead} placeholder="No Reporting Manager" searchable portalMenu onChange={(value) => { const selectedTeamLead = teamLeadOptions.find((item) => item._id === value); setForm((current) => ({ ...current, teamLead: value, reportingManager: selectedTeamLead ? selectedTeamLead.employeeId || selectedTeamLead.name : "" })); }} options={teamLeadOptions.map((teamLead) => ({ value: teamLead._id, label: teamLead.role === "HR" ? `${teamLead.name} — HR` : `${teamLead.employeeId || "-"} - ${teamLead.name}` }))} />
              <InputField label="Current Salary" name="salary" value={form.salary} onChange={(event) => { const value = event.target.value; if (/^\d*$/.test(value) && (value === "" || Number(value) > 0)) handleChange(event); }} inputMode="numeric" />
              <label className={`flex h-[42px] items-center gap-2 rounded-md border border-gray-200 px-3 text-sm text-gray-700 ${!employmentDetailsComplete ? "cursor-not-allowed opacity-70" : ""}`}><input type="checkbox" checked={Boolean(form.salaryOnHold)} disabled={!employmentDetailsComplete} onChange={(event) => setForm((current) => ({ ...current, salaryOnHold: event.target.checked }))} /> Salary on hold</label>
              <CustomDropdown label="Bond Period Duration" value={form.bondPeriodDuration} onChange={handleBondPeriodSelect} options={masterOptions.bondPeriod.length ? masterOptions.bondPeriod : ["15 Days", "1 Month", "2 Months", "3 Months", "6 Months"]} searchable portalMenu />
            </div>}
            <Checkbox label="Bond Document Cheque" description="Select if a cheque is being provided for the bond." compact className="md:col-span-3 min-h-11 rounded-md border border-gray-200 px-3 py-2 dark:border-gray-700" checked={Boolean(form.bondDocumentCheque)} onChange={(checked) => setForm((current) => ({ ...current, bondDocumentCheque: checked, ...(!checked ? { chequeNumber: "", chequeAccountNumber: "", chequeAmount: "", chequeDate: "" } : {}) }))} />
            {form.bondDocumentCheque && <div className="md:col-span-3 grid grid-cols-1 items-start gap-4 md:grid-cols-3"><InputField label="Cheque Number" name="chequeNumber" value={form.chequeNumber} onChange={handleChange} /><InputField label="Cheque Account Number" name="chequeAccountNumber" value={form.chequeAccountNumber} onChange={handleChange} /><InputField label="Cheque Amount" name="chequeAmount" value={form.chequeAmount} onChange={handleChange} /><CalendarPicker label="Cheque Date" mode="date" value={form.chequeDate} onChange={(value) => setForm((current) => ({ ...current, chequeDate: value }))} /><div className="md:col-span-3">{(() => { const file = form.documents.bondDocument || existingDocuments.bondDocument; const url = form.documents.bondDocument?.dataUri || existingDocuments.bondDocument?.url; const type = form.documents.bondDocument?.type || existingDocuments.bondDocument?.resource_type || existingDocuments.bondDocument?.format; return <FileUploadField onRemove={() => removeDocument("bondDocument")} label="Bond / Cheque Document" name="bondDocument" accept=".pdf,.jpg,.jpeg,.png,.webp" hint="PDF, JPG, PNG or WEBP · up to 5 MB" onChange={(event) => handleProof("bondDocument", event.target.files?.[0])} fileName={file?.name || (existingDocuments.bondDocument?.url ? "Uploaded document" : "")} currentFileLabel={existingDocuments.bondDocument?.url ? "Uploaded document" : undefined} selectedPreviewUrl={url} previewType={type === "raw" || type === "pdf" || type === "application/pdf" ? "pdf" : type?.startsWith("image/") || type === "image" ? "image" : undefined} onPreviewCurrent={url && canViewEmployeeDocuments ? () => previewEmployeeDocument(url, "Bond / Cheque Document", type) : undefined} onDownloadCurrent={existingDocuments.bondDocument?.url && canDownloadEmployeeDocuments ? () => downloadEmployeeDocument(existingDocuments.bondDocument.url, "Bond / Cheque Document") : undefined} />; })()}</div></div>}
            <div className="md:col-span-3 grid grid-cols-1 items-end gap-4 border-t border-gray-200 pt-4 md:grid-cols-3">
              <CustomDropdown label="Experience" value={form.experienceType} onChange={handleSelect("experienceType")} options={["Fresher", "Experienced", "Intern"]} />
              {["Experienced", "Intern"].includes(form.experienceType) ? <CustomDropdown label="Total Experience (Years)" value={form.totalExperienceYears} onChange={handleSelect("totalExperienceYears")} options={masterOptions.totalExperience} placeholder="Select total experience" searchable portalMenu /> : null}
            </div>
          </>
        ) : null}
        {step === 2 ? <EmploymentHistory uploadErrors={uploadErrors} form={form} setForm={setForm} employeeJoiningDate={form.dateOfJoining} documents={true} hideUploaded={false} onFiles={handleEmploymentFiles} onView={({ url, label, type }) => previewEmployeeDocument(url, label, type)} onDownload={(url, label) => downloadEmployeeDocument(url, label)} /> : null}
        {step === 2 ? <div className="md:col-span-3 space-y-3"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Qualification Details</h3><button type="button" onClick={addQualification} aria-label="Add qualification" title="Add qualification" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fff1ed] text-[#f84525] transition hover:bg-[#ffe1d8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f84525]"><FiPlus size={21} aria-hidden="true" /></button></div>{form.qualifications.map((item, index) => <div key={item.id || index} className="rounded-lg border p-3"><div className="mb-2 flex justify-end"><button type="button" className="text-xs font-semibold text-red-600" onClick={() => setForm((current) => ({ ...current, qualifications: current.qualifications.filter((_, itemIndex) => itemIndex !== index) }))}>Remove</button></div><div className="grid gap-3 md:grid-cols-2"><CustomDropdown label="Qualification" value={item.level} onChange={(value) => updateQualification(index, "level", value)} options={masterOptions.qualification} placeholder="Select qualification" /><InputField hidden={!qualificationHasSpecialization(item.level)} label="Course / Specialization" value={item.course} onChange={(e) => updateQualification(index, "course", e.target.value)} /><InputField label="Institute / University" value={item.institute} onChange={(e) => updateQualification(index, "institute", e.target.value)} /><CalendarPicker label="Passing Year" mode="year" value={item.passingYear} onChange={(value) => setForm((current) => ({ ...current, qualifications: current.qualifications.map((entry, itemIndex) => itemIndex === index ? { ...entry, passingYear: value } : entry) }))} /><div className="md:col-span-2"><FileUploadField onRemove={() => setForm(current => ({ ...current, qualifications: current.qualifications.map(entry => entry.id === item.id ? { ...entry, documents: { ...entry.documents, marksheet: null } } : entry) }))} label={`${item.level || "Qualification"} Marksheet`} error={uploadErrors[`qualification-marksheet-${index}`]} name={`qualification-marksheet-${index}`} accept=".pdf,.jpg,.jpeg,.png,.webp" disabled={!item.level} hint="Select qualification first. JPG, PNG, WEBP or PDF, up to 5 MB." fileName={item.documents?.marksheet?.name}
                  selectedPreviewUrl={item.documents?.marksheet?.dataUri || item.documents?.marksheet?.url}
                  previewTitle={`${item.level || "Qualification"} Marksheet`}
                  previewType={item.documents?.marksheet?.resource_type === "raw" || ["pdf", "application/pdf"].includes(item.documents?.marksheet?.format || item.documents?.marksheet?.type) ? "pdf" : undefined}
                  onPreviewCurrent={(item.documents?.marksheet?.dataUri || item.documents?.marksheet?.url) && canViewEmployeeDocuments ? () => previewEmployeeDocument(item.documents.marksheet.dataUri || item.documents.marksheet.url, `${item.level || "Qualification"} Marksheet`, item.documents.marksheet.type || item.documents.marksheet.format || item.documents.marksheet.resource_type) : undefined}
                  onDownloadCurrent={item.documents?.marksheet?.url && canDownloadEmployeeDocuments ? () => downloadEmployeeDocument(item.documents.marksheet.url, `${item.level || "Qualification"} Marksheet`) : undefined}
                  onChange={(event) => handleQualificationMarksheet(index, event.target.files?.[0])} /></div></div></div>)}</div> : null}
        {step === 2 && <div className="md:col-span-3 space-y-4">
          <section className="border-t border-gray-200 pt-4">
            <div className="flex items-center justify-between gap-3">
              <div><h3 className="text-sm font-semibold text-gray-900">Salary increment history</h3><p className="mt-1 text-xs text-gray-500">Add past or planned increments. Past entries are marked applied; future entries stay scheduled.</p></div>
              <button type="button" onClick={() => setForm((current) => ({ ...current, initialSalaryReviews: [...(current.initialSalaryReviews || []), { _clientId: crypto.randomUUID(), effectiveDate: "", incrementAmount: "", nextIncrementDate: "", reason: "" }] }))} aria-label="Add salary increment" title="Add salary increment" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fff1ed] text-[#f84525] transition hover:bg-[#ffe1d8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f84525]"><FiPlus size={21} aria-hidden="true" /></button>
            </div>
            {(form.initialSalaryReviews || []).map((review, index) => <div key={review._id || review._clientId || index} className="mt-3 rounded-lg border border-gray-200 bg-white p-4">
              <div className="mb-4 flex items-center justify-between"><h4 className="text-sm font-semibold text-gray-800">Increment {index + 1}{review._id ? " · saved" : ""}</h4>{!review._id && <button type="button" onClick={() => setForm((current) => ({ ...current, initialSalaryReviews: current.initialSalaryReviews.filter((_, itemIndex) => itemIndex !== index) }))} aria-label={`Remove salary increment ${index + 1}`} className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"><FiX size={15} /> Remove</button>}</div>
              <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
                <InputField label="Increment Amount" type="number" min="0.01" step="0.01" value={review.incrementAmount} onChange={(event) => setForm((current) => ({ ...current, initialSalaryReviews: current.initialSalaryReviews.map((item, itemIndex) => itemIndex === index ? { ...item, incrementAmount: event.target.value } : item) }))} />
                <CalendarPicker label="Next Review Date" mode="date" value={review.nextIncrementDate} onChange={(value) => setForm((current) => ({ ...current, initialSalaryReviews: current.initialSalaryReviews.map((item, itemIndex) => itemIndex === index ? { ...item, nextIncrementDate: value } : item) }))} />
                <label className="block text-sm font-medium text-gray-700 md:col-span-full">Review remarks<textarea maxLength={1000} value={review.reason} onChange={(event) => setForm((current) => ({ ...current, initialSalaryReviews: current.initialSalaryReviews.map((item, itemIndex) => itemIndex === index ? { ...item, reason: event.target.value } : item) }))} className="mt-1 min-h-20 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-[#f84525] focus:outline-none focus:ring-1 focus:ring-[#f84525]" /></label>
              </div>
            </div>)}
          </section>
        </div>}

        {step === 3 ? (
          <>
            <InputField label="Bank Holder Name" name="bankHolderName" value={form.bankHolderName} onChange={handleChange} maxLength={100} />
            <InputField label="Bank Name" name="bankName" value={form.bankName} onChange={handleChange} maxLength={100} />
            <InputField label="Bank Account Number" name="bankAccountNumber" value={form.bankAccountNumber} onChange={handleChange} inputMode="numeric" maxLength={18} />
            <InputField label="Bank IFSC Code" name="bankIfscCode" value={form.bankIfscCode} onChange={handleChange} maxLength={11} />
            <div className="md:col-span-3"><FileUploadField onRemove={() => removeDocument("passbook")} label="Bank Proof / Passbook" name="passbook" accept=".pdf,.jpg,.jpeg,.png,.webp" hint="PDF, JPG, PNG or WEBP · up to 5 MB" onChange={(event) => handleProof("passbook", event.target.files?.[0])} fileName={form.documents.passbook?.name || existingDocuments.passbook?.name || (existingDocuments.passbook?.url ? "Uploaded document" : "")} currentFileLabel={existingDocuments.passbook?.url ? "Uploaded document" : undefined} selectedPreviewUrl={form.documents.passbook?.dataUri || existingDocuments.passbook?.url} previewType={form.documents.passbook?.type === "application/pdf" || existingDocuments.passbook?.format === "pdf" || existingDocuments.passbook?.resource_type === "raw" ? "pdf" : form.documents.passbook?.type?.startsWith("image/") || existingDocuments.passbook?.resource_type === "image" ? "image" : undefined} onPreviewCurrent={(form.documents.passbook?.dataUri || existingDocuments.passbook?.url) && canViewEmployeeDocuments ? () => previewEmployeeDocument(form.documents.passbook?.dataUri || existingDocuments.passbook.url, "Bank Proof / Passbook", form.documents.passbook?.type || existingDocuments.passbook?.format || (existingDocuments.passbook?.resource_type === "raw" ? "pdf" : existingDocuments.passbook?.resource_type)) : undefined} onDownloadCurrent={existingDocuments.passbook?.url && canDownloadEmployeeDocuments ? () => downloadEmployeeDocument(existingDocuments.passbook.url, "Bank Proof / Passbook") : undefined} /></div>
          </>
        ) : null}

        {step === 4 ? (
          <div className="md:col-span-3 space-y-5">
            <div><h3 className="mb-2 font-semibold text-gray-900 dark:text-gray-100">Permanent Address</h3><AddressFields value={form.permanentAddress} errors={addressErrors.permanentAddress} onChange={handleNamedAddressChange("permanentAddress")} /></div>
            <div><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold text-gray-900 dark:text-gray-100">Alternate / Current Address</h3><label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-600 dark:text-gray-300"><input type="checkbox" checked={JSON.stringify(form.alternateAddress || {}) === JSON.stringify(form.permanentAddress || {})} onChange={(event) => { if (event.target.checked) setForm((current) => ({ ...current, alternateAddress: { ...(current.permanentAddress || {}) } })); }} /> Same as Permanent Address</label></div><AddressFields value={form.alternateAddress} errors={addressErrors.alternateAddress} onChange={handleNamedAddressChange("alternateAddress")} /></div>
            <div>{(() => {
              const file = form.documents.addressProof || existingDocuments.addressProof;
              const url = form.documents.addressProof?.dataUri || existingDocuments.addressProof?.url;
              const type = file?.type || file?.format || file?.resource_type;
              return <FileUploadField onRemove={() => removeDocument("addressProof")} label="Address Proof" name="addressProof" accept=".pdf,.jpg,.jpeg,.png,.webp" hint="PDF, JPG, PNG or WEBP · up to 5 MB" error={uploadErrors.addressProof}
                onChange={(event) => handleProof("addressProof", event.target.files?.[0])}
                fileName={file?.name || (url ? "Uploaded document" : "")}
                selectedPreviewUrl={url}
                previewTitle="Address Proof"
                previewType={type === "raw" || type === "pdf" || type === "application/pdf" ? "pdf" : type === "image" || type?.startsWith("image/") ? "image" : undefined}
                onPreviewCurrent={url && canViewEmployeeDocuments ? () => previewEmployeeDocument(url, "Address Proof", type) : undefined}
                onDownloadCurrent={existingDocuments.addressProof?.url && canDownloadEmployeeDocuments ? () => downloadEmployeeDocument(existingDocuments.addressProof.url, "Address Proof") : undefined}
              />;
            })()}</div>
          </div>
        ) : null}

        {step === 5 ? (
          <div className="md:col-span-3">
            {isEditMode && form.previousEmployments?.some((company) => Object.values(company.documents || {}).some((file) => Array.isArray(file) ? file.some((item) => item?.url) : file?.url)) ? <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50/50 p-4"><h3 className="mb-3 font-semibold text-gray-900">Previous company documents</h3><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{form.previousEmployments.flatMap((company) => Object.entries(company.documents || {}).flatMap(([key, value]) => (Array.isArray(value) ? value : [value]).filter((file) => file?.url).map((file, index) => ({ company, key, file, index })))).map(({ company, key, file, index }) => { const label = `${company.companyName} — ${key === "salarySlips" ? `Salary Slip ${index + 1}` : key}`; return <div key={`${company.id}-${key}-${index}`} className="flex items-center justify-between gap-2 rounded border border-blue-200 bg-white px-3 py-2 text-sm text-blue-700"><span className="min-w-0 truncate">{label}</span><span className="flex shrink-0 gap-2">{canViewEmployeeDocuments && <button type="button" onClick={() => previewEmployeeDocument(file.url, label, file.resource_type || file.format)} className="inline-flex items-center gap-1 font-semibold"><FiEye />View</button>}{canDownloadEmployeeDocuments && <button type="button" onClick={() => downloadEmployeeDocument(file.url, label)} className="inline-flex items-center gap-1 font-semibold"><FiDownload />Download</button>}</span></div>; })}</div></div> : null}
            {isEditMode && Object.entries(existingDocuments).some(([, file]) => file?.url) ? <div className="mb-5 rounded-lg border border-green-200 bg-green-50/50 p-4"><h3 className="mb-3 font-semibold text-gray-900">Uploaded documents</h3><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(existingDocuments).filter(([, file]) => file?.url).map(([key, file]) => { const label = key === "photo" ? "Employee Photo" : employeeCreateDocumentFields.find(([field]) => field === key)?.[1] || key; return <div key={key} className="flex items-center justify-between gap-2 rounded border border-green-200 bg-white px-3 py-2 text-sm text-green-700"><span>{label}</span><span className="flex shrink-0 gap-2">{canViewEmployeeDocuments && <button type="button" onClick={() => previewEmployeeDocument(file.url, label, file.resource_type || file.format)} className="inline-flex items-center gap-1 font-semibold"><FiEye />View</button>}{canDownloadEmployeeDocuments && <button type="button" onClick={() => downloadEmployeeDocument(file.url, label)} className="inline-flex items-center gap-1 font-semibold"><FiDownload />Download</button>}</span></div>; })}</div></div> : null}
            <h3 className="mb-3 font-semibold text-gray-900">Upload remaining documents</h3>
            <FileUploadField onRemove={() => removeDocument("photo")} label="Employee Photo" error={uploadErrors["employee-photo"]} name="employee-photo" accept=".jpg,.jpeg,.png,.webp" hint="White-background JPG, PNG or WEBP · up to 5 MB" onChange={(event) => handlePhoto(event.target.files?.[0])} fileName={form.photo?.name || (existingDocuments.photo?.url ? "Uploaded photo" : "")} selectedPreviewUrl={existingDocuments.photo?.url} previewType="image" currentFileLabel={existingDocuments.photo?.url ? "Uploaded photo" : undefined} onPreviewCurrent={existingDocuments.photo?.url && canViewEmployeeDocuments ? () => previewEmployeeDocument(existingDocuments.photo.url, "Employee Photo", "image") : undefined} onDownloadCurrent={existingDocuments.photo?.url && canDownloadEmployeeDocuments ? () => downloadEmployeeDocument(existingDocuments.photo.url, "Employee Photo") : undefined} />
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {employeeCreateDocumentFields.map(([key, label]) => { const file = form.documents[key] || existingDocuments[key]; const url = form.documents[key]?.dataUri || existingDocuments[key]?.url; const type = form.documents[key]?.type || existingDocuments[key]?.resource_type || existingDocuments[key]?.format; return <FileUploadField onRemove={() => removeDocument(key)} key={key} error={uploadErrors[key]} label={label} name={key} accept=".pdf,.jpg,.jpeg,.png,.webp" hint={["aadhaarCard", "panCard", "bloodGroupProof"].includes(key) ? "White-background scan or full-page PDF · JPG, PNG, WEBP or PDF · up to 5 MB" : "PDF, JPG, PNG or WEBP · up to 5 MB"} onChange={(event) => handleProof(key, event.target.files?.[0])} fileName={file?.name || (existingDocuments[key]?.url ? "Uploaded document" : "")} currentFileLabel={existingDocuments[key]?.url ? "Uploaded document" : undefined} selectedPreviewUrl={url} previewType={type === "raw" || type === "pdf" || type === "application/pdf" ? "pdf" : type?.startsWith("image/") || type === "image" ? "image" : undefined} onPreviewCurrent={url && canViewEmployeeDocuments ? () => previewEmployeeDocument(url, label, type) : undefined} onDownloadCurrent={existingDocuments[key]?.url && canDownloadEmployeeDocuments ? () => downloadEmployeeDocument(existingDocuments[key].url, label) : undefined} />; })}
            </div>
          </div>
        ) : null}

        {step === 6 ? (
          <div className="md:col-span-3 space-y-6"><EmployeeChecklist value={form} onChange={handleChecklist} /></div>
        ) : null}

        {step === 7 ? <EmployeeCreateReview isEditMode={isEditMode} form={{ ...form, useDefaultPassword }} employees={employeeOptions} onEdit={setStep} /> : null}

        <div className="flex justify-between border-t border-gray-100 pt-4 dark:border-gray-800 md:col-span-3">
          <Button type="button" variant="secondary" text="Previous" disabled={step === 1} onClick={() => setStep((value) => Math.max(1, value - 1))} />
          <div className="flex gap-2">
            {step < 7 ? <Button key="next-step" type="button" text="Next" onClick={nextStep} /> : <Button key="save-employee" type="button" onClick={handleSubmit} text={isEditMode ? "Update Employee" : "Add Employee"} loading={saving} className="min-w-40" />}
          </div>
        </div>
      </form>
      {documentPreview?.bytes ? <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 sm:p-4"><div className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg bg-white shadow-xl"><div className="flex shrink-0 items-center justify-between border-b px-4 py-3"><h2 className="truncate font-semibold text-gray-900">{documentPreview.title}</h2><button type="button" onClick={closeDocumentPreview} aria-label="Close preview" className="px-2 text-lg text-gray-500 hover:text-[#f84525]">×</button></div><div className="min-h-0 flex-1 overflow-auto bg-gray-100 p-3"><div className="mx-auto max-w-3xl bg-white shadow"><PdfDocumentViewer key={documentPreview.requestId} bytes={documentPreview.bytes} /></div></div></div></div> : <FilePreviewModal title={documentPreview?.title} url={documentPreview?.url} previewType={documentPreview?.previewType} onClose={closeDocumentPreview} />}
    </div>
  );
};

export default EmployeeCreate;
