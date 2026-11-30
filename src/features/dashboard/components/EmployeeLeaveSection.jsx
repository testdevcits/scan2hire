import Button from "../../../components/ui/Button";
import DateRangePicker from "../../../components/ui/DateRangePicker/DateRangePicker";
import CustomDropdown from "../../../components/ui/Select/CustomDropdown";
import EmptyState from "../../../components/ui/EmptyState";
import InputField from "../../../components/ui/Input/InputField";
import { Card, ScrollCard } from "./EmployeeDashboardPrimitives";
import { leaveUsesEarnedBalance } from "../utils/leaveUtils";

const LEAVE_TYPES = [
  { value: "earned_leave", label: "EL - Earned Leave" },
  { value: "sick_leave", label: "SL - Sick Leave" },
  { value: "urgent_leave", label: "Urgent Leave" },
  { value: "optional_leave", label: "Optional Leave" },
  { value: "half_day", label: "Half Day" },
  { value: "full_day", label: "Full Day" },
  { value: "unpaid_leave", label: "Unpaid Leave (HR approval required)" },
];

const EmployeeLeaveSection = ({
  leaveProbation,
  leaveBalance,
  leaveForm,
  setLeaveForm,
  leaveMinDate,
  applyLeave,
  canApplyLeave,
  showLeaveForm,
  setShowLeaveForm,
  leaveSaving,
  draftSaving,
  saveLeaveDraft,
  activeDraftId,
  setActiveDraftId,
  includeLeaveAttachment,
  setIncludeLeaveAttachment,
  handleLeaveAttachmentPaste,
  handleLeaveAttachment,
  toast,
  canViewLeaveDrafts,
  canDeleteLeaveDraft,
  leaveDrafts,
  openLeaveDraft,
  deleteLeaveDraft,
  leaves,
  setSelectedLeave,
}) => (
  <div className="flex-1 min-h-0 flex flex-col gap-4">
    {leaveProbation?.required && !leaveProbation.paidLeaveEligible && (
      <div className="mb-4 rounded border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">
        Paid leave is unavailable until HR confirms probation. Expected end:{" "}
        {leaveProbation.expectedEndDate || "Not configured"}. You can request unpaid leave for HR
        approval.
      </div>
    )}
    {leaveBalance && (
      <div className="flex-shrink-0 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          ["Earned Leave", leaveBalance.earned_leave],
          ["Sick Leave", leaveBalance.sick_leave],
          ["Optional Leave", leaveBalance.optional_leave],
        ].map(([label, item]) => (
          <Card key={label} className="p-4">
            <p className="font-semibold text-gray-900 dark:text-gray-100">{label}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Used {item.used} / {item.total} &middot; Available{" "}
              <span className="text-[#f84525] font-semibold">{item.remaining}</span>
            </p>
          </Card>
        ))}
      </div>
    )}

    <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 gap-4">
      <ScrollCard
        title="Apply Leave"
        subtitle="Fill out the form to submit a leave request."
        action={
          canApplyLeave ? (
            <div className="flex items-center gap-2">
              <Button
                text={showLeaveForm ? "Close Form" : "Open Leave Form"}
                type="button"
                onClick={() => setShowLeaveForm((prev) => !prev)}
              />
            </div>
          ) : null
        }
      >
        {showLeaveForm ? (
          <form
            id="leave-application-form"
            onSubmit={applyLeave}
            className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5"
          >
            <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
              <CustomDropdown
                label="Leave Type"
                value={leaveForm.type}
                showPlaceholder={false}
                options={LEAVE_TYPES.filter(
                  (option) =>
                    !leaveProbation ||
                    leaveProbation.paidLeaveEligible ||
                    option.value === "unpaid_leave"
                )}
                onChange={(value) =>
                  setLeaveForm((prev) => ({
                    ...prev,
                    type: value,
                    fromDate: "",
                    toDate: "",
                  }))
                }
                buttonClassName="h-10"
                portalMenu
                placement="bottom"
              />
              {leaveBalance?.[
                leaveUsesEarnedBalance(leaveForm.type) ? "earned_leave" : leaveForm.type
              ] && (
                <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">
                  Available{" "}
                  {leaveUsesEarnedBalance(leaveForm.type)
                    ? "from Earned Leave"
                    : "for this leave type"}
                  :{" "}
                  {
                    leaveBalance[
                      leaveUsesEarnedBalance(leaveForm.type) ? "earned_leave" : leaveForm.type
                    ].remaining
                  }{" "}
                  day(s).
                  {leaveUsesEarnedBalance(leaveForm.type)
                    ? ` ${leaveForm.type.replace(/_/g, " ")} is deducted from EL${leaveForm.type === "half_day" ? " at 0.5 day" : leaveForm.type === "full_day" ? " at 1 day" : ""}.`
                    : ""}
                </span>
              )}
            </div>
            <InputField
              label="Subject / Title"
              name="leaveTitle"
              value={leaveForm.title}
              onChange={(e) => setLeaveForm((prev) => ({ ...prev, title: e.target.value }))}
              required
            />
            <div className="md:col-span-2">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Leave Date Range
              </p>
              <DateRangePicker
                value={{ start: leaveForm.fromDate, end: leaveForm.toDate }}
                minDate={leaveMinDate}
                onApply={({ start, end }) => {
                  if (leaveMinDate && (start < leaveMinDate || end < leaveMinDate)) {
                    toast.error("Please select a future date.");
                    return;
                  }
                  setLeaveForm((prev) => ({ ...prev, fromDate: start, toDate: end }));
                }}
                className="mt-1.5"
              />
              {leaveMinDate && (
                <p className="mt-1 text-xs text-gray-500">
                  {leaveForm.type === "optional_leave"
                    ? "Optional leave can be selected only for future calendar dates."
                    : "Earned leave can be selected from tomorrow onward."}
                </p>
              )}
            </div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 md:col-span-2">
              Reason for Leave
              <textarea
                value={leaveForm.content}
                onChange={(e) => setLeaveForm((prev) => ({ ...prev, content: e.target.value }))}
                className="mt-1.5 w-full border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#f84525]/40 focus:border-[#f84525]"
                required
              />
            </label>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 md:col-span-2">
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={includeLeaveAttachment}
                  onChange={(e) => {
                    setIncludeLeaveAttachment(e.target.checked);
                    if (!e.target.checked) setLeaveForm((prev) => ({ ...prev, attachment: null }));
                  }}
                  className="accent-[#f84525]"
                />{" "}
                Add attachment
              </span>
              {includeLeaveAttachment && (
                <div
                  tabIndex={0}
                  onPaste={handleLeaveAttachmentPaste}
                  className="mt-1.5 rounded-lg border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 p-3 focus:outline-none focus:ring-2 focus:ring-[#f84525]/40"
                >
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => handleLeaveAttachment(e.target.files?.[0])}
                    className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 bg-white dark:bg-gray-900 dark:text-gray-100 text-sm"
                  />
                  <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                    Paste copied image here or choose file.
                  </p>
                </div>
              )}
              {leaveForm.attachment?.name && (
                <span className="mt-1.5 block text-xs text-gray-500 dark:text-gray-400">
                  Selected: {leaveForm.attachment.name}
                </span>
              )}
            </label>
            <div className="flex flex-wrap gap-3 md:col-span-2">
              <Button
                text="Final Submit"
                type="submit"
                loading={leaveSaving}
                disabled={draftSaving}
              />
              <Button
                text={activeDraftId ? "Update Draft" : "Save as Draft"}
                variant="secondary"
                onClick={saveLeaveDraft}
                loading={draftSaving}
                disabled={leaveSaving}
              />
              {activeDraftId && (
                <Button
                  text="New Request"
                  variant="secondary"
                  disabled={leaveSaving || draftSaving}
                  onClick={() => {
                    setActiveDraftId("");
                    setLeaveForm({
                      type:
                        leaveProbation && !leaveProbation.paidLeaveEligible
                          ? "unpaid_leave"
                          : "earned_leave",
                      title: "",
                      content: "",
                      fromDate: "",
                      toDate: "",
                      attachment: null,
                    });
                    setIncludeLeaveAttachment(false);
                  }}
                />
              )}
            </div>
          </form>
        ) : (
          <EmptyState text="Open the form to apply for leave." />
        )}
      </ScrollCard>

      <div className="min-w-0 space-y-5">
        {canViewLeaveDrafts && (
          <ScrollCard title="Saved Drafts">
            {leaveDrafts.length === 0 ? (
              <EmptyState text="No saved drafts." />
            ) : (
              leaveDrafts.map((draft) => (
                <div
                  key={draft._id}
                  className="flex w-full items-center justify-between gap-3 border-t border-gray-100 px-5 py-3 text-left text-sm dark:border-gray-800"
                >
                  <button
                    type="button"
                    disabled={leaveSaving || draftSaving}
                    onClick={() => openLeaveDraft(draft)}
                    className="min-w-0 flex-1 text-left hover:text-[#f84525]"
                  >
                    <b className="block truncate">{draft.title}</b>
                    <span className="text-xs text-gray-500">
                      {draft.fromDate}
                      {draft.toDate ? ` to ${draft.toDate}` : ""}
                    </span>
                  </button>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={leaveSaving || draftSaving}
                      onClick={() => openLeaveDraft(draft)}
                      className="text-xs font-semibold text-[#f84525]"
                    >
                      Edit
                    </button>
                    {canDeleteLeaveDraft && (
                      <button
                        type="button"
                        disabled={leaveSaving || draftSaving}
                        onClick={() => deleteLeaveDraft(draft._id)}
                        className="text-xs font-semibold text-red-600"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </ScrollCard>
        )}
        <ScrollCard title="My Leaves">
          {leaves.length === 0 ? (
            <EmptyState text="No leaves applied." />
          ) : (
            leaves.map((leave) => (
              <button
                type="button"
                key={leave._id}
                onClick={() => setSelectedLeave(leave)}
                className="w-full text-left grid grid-cols-1 gap-1 border-t border-gray-100 px-4 py-3 text-sm text-gray-800 transition-colors hover:bg-[#fff8f6] dark:border-gray-800 dark:text-gray-200 dark:hover:bg-gray-800/60 sm:grid-cols-4 sm:gap-2 sm:px-5"
              >
                <span className="font-medium">{leave.title || leave.type.replace("_", " ")}</span>
                <span>{new Date(leave.fromDate).toLocaleDateString()}</span>
                <span className="capitalize">{leave.status}</span>
                <span className="truncate">{leave.hrComment || "-"}</span>
              </button>
            ))
          )}
        </ScrollCard>
      </div>
    </div>
  </div>
);

export default EmployeeLeaveSection;
