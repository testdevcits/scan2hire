import CommonModal from "../../../components/ui/Modal/CommonModal";
import InputField from "../../../components/ui/Input/InputField";
import CustomDropdown from "../../../components/ui/Select/CustomDropdown";
import { DynamicButton } from "../../../components/ui/Button";
import LeaveReviewDetails from "../LeaveReviewDetails";
import {
  formatLeaveDate,
  formatLeaveDateTime,
  labelizeLeaveValue,
  leaveBalanceTypes,
} from "../utils/leaveReportUtils";

const EmployeeLeaveBalanceDrawer = ({
  open,
  employeeId,
  balanceData,
  employeeName,
  selectedLeave,
  balanceLoading,
  canAdjust,
  adjustmentType,
  setAdjustmentType,
  adjustmentDays,
  setAdjustmentDays,
  adjustmentReason,
  setAdjustmentReason,
  adjustmentSaving,
  onSubmitAdjustment,
  canReview,
  canDelete,
  updatingId,
  onReview,
  onDelete,
  onClose,
}) => {
  if (!employeeId) return null;

  const footer = ((canReview && selectedLeave?.status === "pending") || canDelete) && (
    <>
      {canReview && selectedLeave?.status === "pending" && (
        <>
          <DynamicButton
            type="button"
            variant="success"
            onClick={() => onReview(selectedLeave._id, "approved")}
            disabled={updatingId === selectedLeave._id}
          >
            Approve
          </DynamicButton>
          <DynamicButton
            type="button"
            variant="danger"
            onClick={() => onReview(selectedLeave._id, "rejected")}
            disabled={updatingId === selectedLeave._id}
          >
            Reject
          </DynamicButton>
        </>
      )}
      {canDelete && (
        <DynamicButton
          type="button"
          variant="danger"
          onClick={onDelete}
          disabled={updatingId === selectedLeave?._id}
        >
          Delete
        </DynamicButton>
      )}
    </>
  );

  return (
    <CommonModal
      drawer
      open={open}
      title="Employee Leaves"
      subtitle={`${employeeName || "Loading employee leaves..."} · Used and available leave by type.`}
      onClose={onClose}
      showClose={!adjustmentSaving}
      className="max-w-2xl"
      bodyClassName="!p-4 sm:!p-5"
      footer={footer}
    >
      {selectedLeave && (
        <div className="mb-4 rounded-md border border-gray-200 bg-gray-50 p-4 text-sm dark:border-gray-700 dark:bg-gray-800">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">Leave request details</h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <p>
              <span className="text-gray-500">Type</span>
              <br />
              <b>{labelizeLeaveValue(selectedLeave.type)}</b>
            </p>
            <p>
              <span className="text-gray-500">Status</span>
              <br />
              <b className="capitalize">{selectedLeave.status}</b>
            </p>
            <p>
              <span className="text-gray-500">From</span>
              <br />
              <b>{formatLeaveDate(selectedLeave.fromDate)}</b>
            </p>
            <p>
              <span className="text-gray-500">To</span>
              <br />
              <b>{formatLeaveDate(selectedLeave.toDate)}</b>
            </p>
          </div>
          {(selectedLeave.reason || selectedLeave.content) && (
            <p className="mt-3 break-words">
              <span className="text-gray-500">Reason</span>
              <br />
              {selectedLeave.reason || selectedLeave.content}
            </p>
          )}
        </div>
      )}

      {balanceLoading && (
        <p className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
          Loading employee leaves...
        </p>
      )}
      {!balanceLoading && !balanceData && (
        <p className="py-8 text-center text-sm text-gray-500">
          Employee leaves could not be loaded.
        </p>
      )}

      {balanceData && !balanceLoading && (
        <>
          <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {leaveBalanceTypes.map(({ value, label }) => {
              const item = balanceData.balance?.[value] || { total: 0, used: 0, remaining: 0 };
              const usagePercent =
                item.total > 0 ? Math.min(100, Math.max(0, (item.used / item.total) * 100)) : 0;

              return (
                <article
                  key={value}
                  className="min-w-0 rounded-sm border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-700 dark:bg-gray-800"
                >
                  <p className="text-xs font-semibold text-gray-700 dark:text-gray-200">{label}</p>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-gray-900 dark:text-gray-100">
                    {item.remaining}
                  </p>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Remaining</p>
                  <p className="mt-3 text-xs tabular-nums text-gray-500 dark:text-gray-400">
                    {item.used} / {item.total} used
                  </p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
                    <div
                      className="h-full rounded-full bg-[#f84525]"
                      style={{ width: `${usagePercent}%` }}
                    />
                  </div>
                </article>
              );
            })}
          </div>

          <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
            Urgent Leave, Half Day (0.5 day), and Full Day requests are deducted from Earned Leave.
          </p>

          {canAdjust && balanceData?.probation?.paidLeaveEligible !== false && (
            <form
              onSubmit={onSubmitAdjustment}
              className="mt-4 grid grid-cols-1 gap-3 border-t border-gray-100 pt-4 dark:border-gray-800 md:grid-cols-2"
            >
              <CustomDropdown
                label="Leave type"
                buttonClassName="min-h-10"
                value={adjustmentType}
                onChange={setAdjustmentType}
                options={leaveBalanceTypes}
                searchable={false}
                showPlaceholder={false}
                portalMenu
              />
              <InputField
                field="number"
                label="Adjust days"
                name="adjustmentDays"
                type="number"
                step="0.5"
                min="-365"
                max="365"
                value={adjustmentDays}
                onChange={(event) => setAdjustmentDays(event.target.value)}
                placeholder="e.g. 2 or -1"
                required
              />
              <InputField
                label="Reason"
                name="adjustmentReason"
                value={adjustmentReason}
                onChange={(event) => setAdjustmentReason(event.target.value)}
                maxLength={500}
                placeholder="Why are you adjusting these leaves?"
                required
              />
              <div className="flex items-end">
                <DynamicButton
                  text="Adjust leaves"
                  type="submit"
                  loading={adjustmentSaving}
                  disabled={!employeeId || balanceLoading}
                  className="min-h-10 w-full whitespace-nowrap"
                />
              </div>
            </form>
          )}

          {canAdjust && (
            <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                Leave adjustments
              </h3>
              {balanceData.adjustments?.length ? (
                <div className="mt-2 space-y-2">
                  {balanceData.adjustments.map((item, index) => (
                    <div
                      key={`${item._id || item.adjustedAt}-${index}`}
                      className="flex min-w-0 flex-col gap-1 rounded-sm border border-gray-100 px-3 py-2 text-xs dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span className="font-medium capitalize text-gray-800 dark:text-gray-100">
                        {item.days > 0 ? "+" : ""}
                        {item.days} days · {labelizeLeaveValue(item.type)}
                      </span>
                      <span className="break-words text-gray-500 dark:text-gray-400">
                        {item.adjustedBy?.name || item.adjustedBy?.email || "HR"} · {item.reason} ·{" "}
                        {formatLeaveDateTime(item.adjustedAt)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm text-gray-500">No leave adjustments yet.</p>
              )}
            </div>
          )}

          <LeaveReviewDetails leave={selectedLeave} />
        </>
      )}
    </CommonModal>
  );
};

export default EmployeeLeaveBalanceDrawer;
