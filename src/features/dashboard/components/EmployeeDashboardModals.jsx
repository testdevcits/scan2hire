import Button from "../../../components/ui/Button";
import CommonModal from "../../../components/ui/Modal/CommonModal";
import InputField from "../../../components/ui/Input/InputField";

const EmployeeDashboardModals = ({
  selected,
  onCloseReview,
  onUpdateReview,
  roundForm,
  setRoundForm,
  roundSaving,
  selectedLeave,
  onCloseLeave,
  formatRound,
}) => (
  <>
    {selected && (
      <CommonModal
        as="form"
        title={selected.name}
        onClose={onCloseReview}
        onSubmit={onUpdateReview}
        className="max-w-lg"
        footer={<Button text="Save Review" type="submit" loading={roundSaving} />}
      >
        <div className="space-y-4">
          <p className="rounded-xl bg-gray-50 p-3.5 text-sm text-gray-700 dark:bg-gray-800/60 dark:text-gray-300">
            Current assigned round: <b>{formatRound(selected.interviewStatus)}</b>
            {selected.currentRoundType ? ` (${selected.currentRoundType.replace("_", " ")})` : ""}.
            HR will move this candidate to the next round after reviewing your report.
          </p>
          <InputField
            field="number"
            label="Score /10"
            name="score"
            type="number"
            min="0"
            max="10"
            step="0.1"
            value={roundForm.score}
            onChange={(event) => setRoundForm((prev) => ({ ...prev, score: event.target.value }))}
            required
          />
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Decision / Comments
            <textarea
              value={roundForm.comments}
              onChange={(event) =>
                setRoundForm((prev) => ({ ...prev, comments: event.target.value }))
              }
              className="mt-1.5 w-full rounded-sm border border-gray-300 px-3 py-2 focus:border-[#f84525] focus:outline-none focus:ring-2 focus:ring-[#f84525]/40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              required
            />
          </label>
        </div>
      </CommonModal>
    )}

    {selectedLeave && (
      <CommonModal
        title={selectedLeave.title || "Leave Request"}
        subtitle={selectedLeave.type?.replace("_", " ")}
        onClose={onCloseLeave}
        className="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            {[
              ["From", new Date(selectedLeave.fromDate).toLocaleDateString()],
              ["To", new Date(selectedLeave.toDate || selectedLeave.fromDate).toLocaleDateString()],
              ["Status", selectedLeave.status],
              ["HR Comment", selectedLeave.hrComment || "-"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-gray-100 p-3.5 dark:border-gray-800"
              >
                <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
                <p className="mt-1 font-semibold capitalize text-gray-900 dark:text-gray-100">
                  {value}
                </p>
              </div>
            ))}
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Reason / Content
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">
              {selectedLeave.content || selectedLeave.reason || "No reason added."}
            </p>
          </div>
          {selectedLeave.attachment?.url && (
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Attachment</p>
              {selectedLeave.attachment.type === "application/pdf" ||
              selectedLeave.attachment.url.toLowerCase().includes(".pdf") ? (
                <iframe
                  title="Leave attachment PDF"
                  src={selectedLeave.attachment.url}
                  className="mt-2 h-72 w-full rounded-lg border border-gray-200"
                />
              ) : (
                <img
                  src={selectedLeave.attachment.url}
                  alt={selectedLeave.attachment.name || "Leave attachment"}
                  className="mt-2 max-h-72 w-full rounded-lg border border-gray-200 object-contain"
                />
              )}
              <a
                href={selectedLeave.attachment.url}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-sm font-medium text-[#f84525] hover:underline"
              >
                Open attachment
              </a>
            </div>
          )}
        </div>
      </CommonModal>
    )}
  </>
);

export default EmployeeDashboardModals;
