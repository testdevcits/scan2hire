/* eslint-disable */
import { useApi } from "../../../contexts/ApiContext";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FiGift } from "react-icons/fi";

import EmployeeDashboardOverview from "../components/EmployeeDashboardOverview";
import EmployeeAttendanceSection from "../components/EmployeeAttendanceSection";
import EmployeeProfileSection from "../components/EmployeeProfileSection";
import EmployeeLeaveSection from "../components/EmployeeLeaveSection";
import EmployeeCandidatesSection from "../components/EmployeeCandidatesSection";
import EmployeeDashboardModals from "../components/EmployeeDashboardModals";
import CommonLoader from "../../../components/ui/CommonLoader";
import { useModal } from "../../../contexts/ModalContext";
import { useToast } from "../../../contexts/ToastContext";
import { isTeamLeadUser } from "../../../utils/roleUtils";
import { leaveUsesEarnedBalance } from "../utils/leaveUtils";
import { formatRound, getMyCurrentRoundReview } from "../utils/interviewUtils";

const minutesToHours = (minutes = 0) => `${Math.floor(minutes / 60)}h ${minutes % 60}m`;

const secondsToClock = (seconds = 0) => {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const hours = String(Math.floor(safeSeconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((safeSeconds % 3600) / 60)).padStart(2, "0");
  const remainingSeconds = String(safeSeconds % 60).padStart(2, "0");
  return `${hours}:${minutes}:${remainingSeconds}`;
};

const toDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const addDays = (date, days) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
};

const fileToDataUri = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const calculateLiveAttendance = (attendanceRecord, currentTime = new Date()) => {
  if (!attendanceRecord?.loginAt) {
    return { totalSeconds: 0, workSeconds: 0, breakSeconds: 0 };
  }

  const endTime = attendanceRecord.logoutAt ? new Date(attendanceRecord.logoutAt) : currentTime;
  const loginTime = new Date(attendanceRecord.loginAt);
  const totalSeconds = Math.max(0, Math.floor((endTime - loginTime) / 1000));
  const breakSeconds = (attendanceRecord.breaks || []).reduce((sum, item) => {
    if (!item.startAt) return sum;
    const breakStart = new Date(item.startAt);
    const breakEnd = item.endAt ? new Date(item.endAt) : endTime;
    return sum + Math.max(0, Math.floor((breakEnd - breakStart) / 1000));
  }, 0);

  return {
    totalSeconds,
    breakSeconds,
    workSeconds: Math.max(0, totalSeconds - breakSeconds),
  };
};

const EmployeeDashboard = ({ section = "all" }) => {
  const { employeeApi } = useApi();
  const isDashboard = section === "all";
  const toast = useToast();
  const { confirm } = useModal();
  const [leaveDrafts, setLeaveDrafts] = useState([]);
  const [activeDraftId, setActiveDraftId] = useState("");
  const [draftSaving, setDraftSaving] = useState(false);
  const [profile, setProfile] = useState(null);
  const [birthdayReminders, setBirthdayReminders] = useState([]);
  const [birthdayTotal, setBirthdayTotal] = useState(0);
  const [moduleAccess, setModuleAccess] = useState({});
  const [candidates, setCandidates] = useState([]);
  const [interviewLogs, setInterviewLogs] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [leaveBalance, setLeaveBalance] = useState(null);
  const [leaveProbation, setLeaveProbation] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [leaveSaving, setLeaveSaving] = useState(false);
  const [roundSaving, setRoundSaving] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    type: leaveProbation && !leaveProbation.paidLeaveEligible ? "unpaid_leave" : "earned_leave",
    title: "",
    fromDate: "",
    toDate: "",
    content: "",
    attachment: null,
  });
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [includeLeaveAttachment, setIncludeLeaveAttachment] = useState(false);
  const todayKey = toDateKey();
  const yesterdayKey = toDateKey(addDays(new Date(), -1));
  const currentMonthKey = todayKey.slice(0, 7);
  const [attendanceDate, setAttendanceDate] = useState(yesterdayKey);
  const [accountCredentials] = useState([]);
  const [credentialForm, setCredentialForm] = useState({
    accountType: "Email",
    title: "",
    loginId: "",
    password: "",
    notes: "",
  });
  const [credentialSaving, setCredentialSaving] = useState(false);
  const [revealedPasswords, setRevealedPasswords] = useState({});
  const [selected, setSelected] = useState(null);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [roundForm, setRoundForm] = useState({
    score: "",
    comments: "",
  });
  const [interviewTab, setInterviewTab] = useState("current");
  const [clockNow, setClockNow] = useState(new Date());
  const [birthdaySplash, setBirthdaySplash] = useState(false);
  const [birthdayTheme, setBirthdayTheme] = useState(0);
  const isBirthday = useMemo(() => {
    const birthday = profile?.celebrateDob || profile?.dob;
    if (!birthday) return false;
    const dob = new Date(birthday);
    const now = new Date();
    return dob.getMonth() === now.getMonth() && dob.getDate() === now.getDate();
  }, [profile?.celebrateDob, profile?.dob]);
  useEffect(() => {
    if (!isBirthday) return undefined;
    setBirthdayTheme(Math.floor(Math.random() * 5));
    setBirthdaySplash(true);
    const timer = setTimeout(() => setBirthdaySplash(false), 5000);
    return () => clearTimeout(timer);
  }, [isBirthday]);
  const isTeamLead = useMemo(() => isTeamLeadUser(profile), [profile]);

  const todayAttendance = useMemo(
    () => attendance.find((item) => item.dateKey === todayKey),
    [attendance, todayKey]
  );
  const dayStarted = Boolean(todayAttendance?.loginAt);
  const dayEnded = Boolean(todayAttendance?.logoutAt);
  const runningBreak = todayAttendance?.breaks?.some((item) => !item.endAt);
  const liveAttendance = useMemo(
    () => calculateLiveAttendance(todayAttendance, clockNow),
    [clockNow, todayAttendance]
  );

  useEffect(() => {
    const timer = setInterval(() => setClockNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const accessRes = await employeeApi.getMyAccess();
      const permissions = accessRes.data.data?.moduleAccess || {};
      const permitted = (key) => permissions[key] === true || permissions[key]?.view === true;
      const empty = () => Promise.resolve({ data: { data: [] } });
      const [profileRes, attendanceRes, leavesRes, candidatesRes, logsRes, draftsRes] =
        await Promise.all([
          employeeApi.getProfile(),
          permitted("attendance") ? employeeApi.getAttendance() : empty(),
          permitted("leaves") ? employeeApi.getLeaves() : empty(),
          permitted("interviews") ? employeeApi.getAssignedCandidates() : empty(),
          permitted("interviews") ? employeeApi.getInterviewLogs() : empty(),
          permitted("leaveDrafts") ? employeeApi.getLeaveDrafts() : empty(),
        ]);
      setLeaveDrafts(draftsRes.data.data || []);
      setProfile(profileRes.data.data);
      setModuleAccess(accessRes.data.data?.moduleAccess || {});
      setAttendance(attendanceRes.data.data || []);
      setLeaves(leavesRes.data.data?.leaves || leavesRes.data.data || []);
      setLeaveBalance(leavesRes.data.data?.balance || null);
      const probation = leavesRes.data.data?.probation;
      setLeaveProbation(probation || null);
      if (probation && !probation.paidLeaveEligible)
        setLeaveForm((current) => ({ ...current, type: "unpaid_leave" }));
      setCandidates(candidatesRes.data.data || []);
      setInterviewLogs(logsRes.data.data?.logs || []);
    } finally {
      setPageLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isDashboard) return undefined;
    let active = true;
    employeeApi
      .getBirthdays({ limit: 4 })
      .then((response) => {
        if (!active) return;
        setBirthdayReminders(response.data.data || []);
        setBirthdayTotal(response.data.total ?? response.data.data?.length ?? 0);
      })
      .catch(() => {
        if (active) {
          setBirthdayReminders([]);
          setBirthdayTotal(0);
        }
      });
    return () => {
      active = false;
    };
  }, [employeeApi, isDashboard]);

  useEffect(() => {
    fetchData().catch((err) =>
      toast.error(err.response?.data?.message || "Unable to load employee dashboard")
    );
  }, [fetchData, toast]);

  const applyLeave = async (e) => {
    e.preventDefault();
    const minimumDate = ["earned_leave", "optional_leave"].includes(leaveForm.type)
      ? toDateKey(addDays(new Date(), 1))
      : "";
    if (minimumDate && leaveForm.fromDate < minimumDate) {
      toast.error("Earned and optional leave must start from a future date.");
      return;
    }
    if (leaveSaving || draftSaving) return;
    if (!leaveForm.title.trim() || !leaveForm.content.trim())
      return toast.error("Enter a subject and reason for leave.");
    if (!leaveForm.fromDate) return toast.error("Select a leave date range.");
    const confirmed = await confirm({
      title: "Submit leave request?",
      message: `${leaveForm.title} · ${leaveForm.type.replace(/_/g, " ")} · ${leaveForm.fromDate} to ${leaveForm.toDate || leaveForm.fromDate}. Submit this request for approval?`,
      confirmText: "Submit Request",
      cancelText: "Keep Editing",
    });
    if (!confirmed) return;
    setLeaveSaving(true);
    try {
      await employeeApi.applyLeave({
        ...leaveForm,
        ...(activeDraftId ? { draftId: activeDraftId } : {}),
        toDate: leaveForm.toDate || leaveForm.fromDate,
      });
      setLeaveForm({
        type: leaveProbation && !leaveProbation.paidLeaveEligible ? "unpaid_leave" : "earned_leave",
        title: "",
        fromDate: "",
        toDate: "",
        content: "",
        attachment: null,
      });
      setActiveDraftId("");
      setIncludeLeaveAttachment(false);
      setShowLeaveForm(false);
      await fetchData();
      toast.success("Leave request submitted");
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to apply leave");
    } finally {
      setLeaveSaving(false);
    }
  };

  const saveLeaveDraft = async () => {
    if (draftSaving || leaveSaving) return;
    if (!leaveForm.title.trim() || !leaveForm.content.trim() || !leaveForm.fromDate) {
      toast.error("Enter subject, reason and leave date before saving a draft.");
      return;
    }
    setDraftSaving(true);
    try {
      const response = await employeeApi.saveLeaveDraft(activeDraftId, leaveForm);
      const draft = response.data.data;
      setActiveDraftId(draft._id);
      setLeaveDrafts((current) => [draft, ...current.filter((item) => item._id !== draft._id)]);
      toast.success("Leave draft saved");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save draft");
    } finally {
      setDraftSaving(false);
    }
  };

  const deleteLeaveDraft = async (draftId) => {
    if (!draftId || leaveSaving || draftSaving) return;
    const confirmed = await confirm({
      title: "Delete draft?",
      message: "This saved leave draft will be permanently deleted.",
      confirmText: "Delete",
      cancelText: "Keep Draft",
      tone: "danger",
    });
    if (!confirmed) return;
    try {
      await employeeApi.deleteLeaveDraft(draftId);
      setLeaveDrafts((current) => current.filter((item) => item._id !== draftId));
      if (activeDraftId === draftId) setActiveDraftId("");
      toast.success("Draft deleted");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to delete draft");
    }
  };

  const openLeaveDraft = (draft) => {
    if (leaveSaving || draftSaving) return;
    setActiveDraftId(draft._id);
    setLeaveForm({
      type: draft.type,
      title: draft.title || "",
      content: draft.content || "",
      fromDate: draft.fromDate || "",
      toDate: draft.toDate || "",
      attachment: draft.attachment?.dataUri ? draft.attachment : null,
    });
    setIncludeLeaveAttachment(Boolean(draft.attachment?.dataUri));
    setShowLeaveForm(true);
    window.requestAnimationFrame(() =>
      document
        .getElementById("leave-application-form")
        ?.scrollIntoView({ behavior: "smooth", block: "center" })
    );
  };

  const handleLeaveAttachment = async (file) => {
    if (!file) {
      setLeaveForm((prev) => ({ ...prev, attachment: null }));
      return;
    }
    if (!file.type.startsWith("image/") && file.type !== "application/pdf") {
      toast.error("Please upload an image or PDF file.");
      return;
    }
    const dataUri = await fileToDataUri(file);
    setLeaveForm((prev) => ({
      ...prev,
      attachment: { dataUri, name: file.name, type: file.type },
    }));
  };

  const handleLeaveAttachmentPaste = async (event) => {
    const file = Array.from(event.clipboardData?.items || [])
      .find((item) => item.kind === "file" && item.type.startsWith("image/"))
      ?.getAsFile();
    if (!file) return;
    event.preventDefault();
    await handleLeaveAttachment(file);
  };

  const updateRound = async (e) => {
    e.preventDefault();
    if (!isTeamLead) {
      toast.error("Only Team Leads can submit interview review results.");
      return;
    }
    if (roundForm.score === "" || !roundForm.comments.trim()) {
      toast.error("Score and comments are required before submitting review");
      return;
    }
    setRoundSaving(true);
    try {
      await employeeApi.updateRound(selected._id, roundForm);
      setSelected(null);
      await fetchData();
      toast.success("Round updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to update round");
    } finally {
      setRoundSaving(false);
    }
  };

  const openReview = (candidate) => {
    if (!isTeamLead) {
      toast.error("Only Team Leads can submit interview review results.");
      return;
    }

    const existingRound = getMyCurrentRoundReview(candidate, profile?._id);

    if (existingRound && !canEmployeeEditReview(existingRound)) {
      toast.error("Review can be edited only on the same day. Contact HR or Admin.");
      return;
    }

    setRoundForm({
      score: existingRound?.score ?? "",
      comments: existingRound?.comments || "",
    });
    setSelected(candidate);
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPasswordSaving(true);
    try {
      await employeeApi.changePassword(passwordForm);
      setPasswordForm({ currentPassword: "", newPassword: "" });
      toast.success("Password updated successfully");
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to update password");
    } finally {
      setPasswordSaving(false);
    }
  };

  const saveAccountCredential = async (e) => {
    e.preventDefault();
    setCredentialSaving(true);
    try {
      await employeeApi.createMyAccountCredential(credentialForm);
      setCredentialForm({
        accountType: "Email",
        title: "",
        loginId: "",
        password: "",
        notes: "",
      });
      await fetchData();
      toast.success("Credential saved");
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to save credential");
    } finally {
      setCredentialSaving(false);
    }
  };

  const deleteAccountCredential = async (credentialId) => {
    try {
      await employeeApi.deleteMyAccountCredential(credentialId);
      await fetchData();
      toast.success("Credential deleted");
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to delete credential");
    }
  };

  const copyValue = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error("Unable to copy");
    }
  };

  const show = (name) => section === name;
  const effectiveModuleAccess =
    moduleAccess || profile?.user?.moduleAccess || profile?.moduleAccess || {};
  const canApplyLeave = Boolean(
    effectiveModuleAccess.leaves?.add || effectiveModuleAccess.leaves?.edit
  );
  const canViewLeaveDrafts = Boolean(
    effectiveModuleAccess.leaveDrafts === true || effectiveModuleAccess.leaveDrafts?.view
  );
  const canDeleteLeaveDraft = Boolean(effectiveModuleAccess.leaveDrafts?.delete);
  const leaveMinDate = ["earned_leave", "optional_leave"].includes(leaveForm.type)
    ? toDateKey(addDays(new Date(), 1))
    : "";

  const currentMonthAttendance = useMemo(
    () => attendance.filter((item) => item.dateKey?.startsWith(currentMonthKey)),
    [attendance, currentMonthKey]
  );

  const monthlySummary = useMemo(() => {
    return currentMonthAttendance.reduce(
      (acc, item) => {
        acc.work += item.totalWorkMinutes || 0;
        acc.breaks += item.totalBreakMinutes || 0;
        acc.present += item.status === "present" ? 1 : 0;
        acc.halfDay += item.status === "half_day" ? 1 : 0;
        acc.running += item.status === "running" ? 1 : 0;
        return acc;
      },
      { work: 0, breaks: 0, present: 0, halfDay: 0, running: 0 }
    );
  }, [currentMonthAttendance]);
  const pendingLeaveCount = useMemo(
    () => leaves.filter((leave) => leave.status === "pending").length,
    [leaves]
  );
  const earnedLeaveRemaining = leaveBalance?.earned_leave?.remaining ?? 0;
  const birthdayPreview = birthdayReminders.slice(0, 4);

  const currentAssignedInterviews = useMemo(() => {
    if (!isTeamLead) return [];
    return candidates.filter(
      (candidate) =>
        !["selected", "rejected"].includes(candidate.interviewStatus) &&
        !getMyCurrentRoundReview(candidate, profile?._id)
    );
  }, [candidates, isTeamLead, profile?._id]);

  const formatDateTime = (date) =>
    date
      ? new Date(date).toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "-";

  const filteredAttendance = useMemo(() => {
    if (!attendanceDate) return attendance.slice(0, 8);
    return attendance.filter((item) => item.dateKey === attendanceDate);
  }, [attendance, attendanceDate]);

  const missingDocuments = useMemo(() => {
    const required = ["photo", "aadhaarCard", "panCard", "passbook", "degree", "resume"];
    return required.filter((key) => !profile?.documents?.[key]?.url);
  }, [profile]);

  if (pageLoading) return <CommonLoader text="Loading employee dashboard..." />;

  return (
    <>
      {birthdaySplash && (
        <div
          className={`birthday-overlay birthday-theme-${birthdayTheme} fixed inset-0 z-[100] flex min-h-screen items-center justify-center overflow-hidden bg-[#f9c8dc] p-6`}
        >
          <div className="birthday-stage" aria-hidden="true">
            <div className="birthday-confetti">
              {Array.from({ length: 28 }, (_, index) => (
                <i
                  key={index}
                  style={{
                    left: `${(index * 37) % 100}%`,
                    top: `${(index * 53) % 100}%`,
                    animationDelay: `${(index % 7) * 0.3}s`,
                    "--confetti-rotate": `${index * 31}deg`,
                  }}
                />
              ))}
            </div>
            <div className="birthday-balloons">
              {Array.from({ length: 12 }, (_, index) => (
                <span
                  key={index}
                  className={`birthday-balloon balloon-${index % 5}`}
                  style={{
                    left: `${(index * 31 + 7) % 96}%`,
                    animationDelay: `${-((index * 1.73) % 8)}s`,
                    "--balloon-sway": `${index % 2 ? 32 : -32}px`,
                    "--balloon-duration": `${6 + (index % 5) * 1.1}s`,
                    "--balloon-start": `${index % 3 === 0 ? 25 + index * 4 : 105 + index * 5}px`,
                    "--balloon-scale": `${0.78 + (index % 4) * 0.13}`,
                  }}
                >
                  <i />
                  <b />
                </span>
              ))}
            </div>
          </div>
          <div className="relative z-10 w-full max-w-md rounded-[2rem] border border-white/80 bg-[#fffafb]/95 px-8 pb-8 pt-7 text-center shadow-[0_25px_70px_#713c6650] backdrop-blur birthday-card">
            <div className="absolute -top-7 left-1/2 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full bg-[#f84525] text-2xl text-white shadow-lg">
              🎉
            </div>
            {profile?.documents?.photo?.url ? (
              <img
                src={profile.documents.photo.url}
                alt={profile.name || "Employee"}
                className="mx-auto mb-4 mt-2 h-28 w-28 rounded-full border-4 border-white object-cover shadow-[0_8px_22px_#b35e8050]"
              />
            ) : (
              <div className="mx-auto mb-4 mt-2 flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-[#ffe3ed] to-[#f9b3ce] text-3xl font-bold text-[#bd496e] shadow-lg">
                {String(profile?.name || "You")
                  .split(" ")
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)}
              </div>
            )}
            <FiGift className="mx-auto mb-2 h-8 w-8 text-[#f84525]" />
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#e4547d]">
              Today is your day
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-[#25233b]">Happy Birthday!</h2>
            <p className="mt-2 text-[#716d80]">Wishing you a wonderful year ahead.</p>
            <div className="mx-auto mt-6 h-2 w-full overflow-hidden rounded-full bg-[#ffe3eb]">
              <div className="h-full w-full animate-pulse rounded-full bg-gradient-to-r from-[#f84525] via-[#ffb347] to-[#f84525]" />
            </div>
          </div>
        </div>
      )}
      <div className="min-h-full flex flex-col gap-5 overflow-x-hidden overflow-y-auto pb-5">
        {missingDocuments.length > 0 && (
          <div className="flex-shrink-0 flex items-start gap-3 bg-gradient-to-r from-[#fff5f3] to-white dark:from-[#2a1712] dark:to-gray-900 border border-[#ffd8cf] dark:border-[#5c2c1f] rounded-2xl px-4 py-3 shadow-sm">
            <span className="mt-1.5 w-2.5 h-2.5 rounded-full bg-[#f84525] flex-shrink-0 ring-4 ring-[#f84525]/10" />
            <p className="text-sm text-gray-700 dark:text-gray-300">
              <span className="font-semibold text-[#f84525]">Documents pending — </span>
              {missingDocuments.join(", ")}.
            </p>
          </div>
        )}

        {isDashboard && (
          <EmployeeDashboardOverview
            profile={profile}
            runningBreak={runningBreak}
            dayStarted={dayStarted}
            dayEnded={dayEnded}
            liveAttendance={liveAttendance}
            secondsToClock={secondsToClock}
            monthlySummary={monthlySummary}
            earnedLeaveRemaining={earnedLeaveRemaining}
            pendingLeaveCount={pendingLeaveCount}
            birthdayPreview={birthdayPreview}
            birthdayTotal={birthdayTotal}
            leaveBalance={leaveBalance}
            leaves={leaves}
          />
        )}

        {show("attendance") && (
          <EmployeeAttendanceSection
            runningBreak={runningBreak}
            dayStarted={dayStarted}
            dayEnded={dayEnded}
            liveAttendance={liveAttendance}
            secondsToClock={secondsToClock}
            attendanceDate={attendanceDate}
            setAttendanceDate={setAttendanceDate}
            yesterdayKey={yesterdayKey}
            todayKey={todayKey}
            filteredAttendance={filteredAttendance}
            minutesToHours={minutesToHours}
          />
        )}

        {show("profile") && (
          <EmployeeProfileSection
            profile={profile}
            accountCredentials={accountCredentials}
            credentialForm={credentialForm}
            setCredentialForm={setCredentialForm}
            saveAccountCredential={saveAccountCredential}
            credentialSaving={credentialSaving}
            revealedPasswords={revealedPasswords}
            setRevealedPasswords={setRevealedPasswords}
            copyValue={copyValue}
            deleteAccountCredential={deleteAccountCredential}
            passwordForm={passwordForm}
            setPasswordForm={setPasswordForm}
            changePassword={changePassword}
            passwordSaving={passwordSaving}
          />
        )}

        {show("leaves") && (
          <EmployeeLeaveSection
            leaveProbation={leaveProbation}
            leaveBalance={leaveBalance}
            leaveForm={leaveForm}
            setLeaveForm={setLeaveForm}
            leaveMinDate={leaveMinDate}
            applyLeave={applyLeave}
            canApplyLeave={canApplyLeave}
            showLeaveForm={showLeaveForm}
            setShowLeaveForm={setShowLeaveForm}
            leaveSaving={leaveSaving}
            draftSaving={draftSaving}
            saveLeaveDraft={saveLeaveDraft}
            activeDraftId={activeDraftId}
            setActiveDraftId={setActiveDraftId}
            includeLeaveAttachment={includeLeaveAttachment}
            setIncludeLeaveAttachment={setIncludeLeaveAttachment}
            handleLeaveAttachmentPaste={handleLeaveAttachmentPaste}
            handleLeaveAttachment={handleLeaveAttachment}
            toast={toast}
            canViewLeaveDrafts={canViewLeaveDrafts}
            canDeleteLeaveDraft={canDeleteLeaveDraft}
            leaveDrafts={leaveDrafts}
            openLeaveDraft={openLeaveDraft}
            deleteLeaveDraft={deleteLeaveDraft}
            leaves={leaves}
            setSelectedLeave={setSelectedLeave}
          />
        )}

        {show("candidates") && (
          <EmployeeCandidatesSection
            interviewLogs={interviewLogs}
            currentAssignedInterviews={currentAssignedInterviews}
            candidates={candidates}
            interviewTab={interviewTab}
            setInterviewTab={setInterviewTab}
            employeeId={profile?._id}
            onReview={openReview}
            formatDateTime={formatDateTime}
          />
        )}

        <EmployeeDashboardModals
          selected={selected}
          onCloseReview={() => setSelected(null)}
          onUpdateReview={updateRound}
          roundForm={roundForm}
          setRoundForm={setRoundForm}
          roundSaving={roundSaving}
          selectedLeave={selectedLeave}
          onCloseLeave={() => setSelectedLeave(null)}
          formatRound={formatRound}
        />
      </div>
    </>
  );
};

export default EmployeeDashboard;
