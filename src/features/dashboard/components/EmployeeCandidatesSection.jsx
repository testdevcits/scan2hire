import { FiBriefcase, FiUsers } from "react-icons/fi";
import Button from "../../../components/ui/Button";
import EmptyState from "../../../components/ui/EmptyState";
import { Kpi, ScrollCard } from "./EmployeeDashboardPrimitives";
import {
  canEmployeeEditReview,
  formatRound,
  getMyCurrentRoundReview,
} from "../utils/interviewUtils";

const EmployeeCandidatesSection = ({
  interviewLogs,
  currentAssignedInterviews,
  candidates,
  interviewTab,
  setInterviewTab,
  employeeId,
  onReview,
  formatDateTime,
}) => (
  <div className="flex-1 min-h-0 flex flex-col gap-4">
    <div className="flex-shrink-0 grid grid-cols-1 md:grid-cols-3 gap-4">
      <Kpi icon={<FiBriefcase />} label="Interviews Taken" value={interviewLogs.length} />
      <Kpi icon={<FiUsers />} label="Pending Interviews" value={currentAssignedInterviews.length} />
      <Kpi
        icon={<FiUsers />}
        label="Assigned Candidates"
        value={candidates.length}
        tone="neutral"
      />
    </div>

    <div className="flex-shrink-0 flex gap-2">
      {[
        ["current", "Current"],
        ["history", "History"],
      ].map(([key, label]) => (
        <Button
          key={key}
          type="button"
          variant="unstyled"
          aria-pressed={interviewTab === key}
          onClick={() => setInterviewTab(key)}
          className={`rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
            interviewTab === key
              ? "border-[#f84525] bg-[#fff5f3] text-[#f84525] dark:bg-[#2a1712]"
              : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
          }`}
        >
          {label}
        </Button>
      ))}
    </div>

    <div className="flex-1 min-h-0">
      {interviewTab === "current" ? (
        <ScrollCard
          title="Assigned Interviews"
          subtitle="HR assigns the current round. You only add the review after taking the interview."
        >
          {currentAssignedInterviews.length === 0 ? (
            <EmptyState text="No assigned candidates." />
          ) : (
            currentAssignedInterviews.map((candidate) => {
              const existingRound = getMyCurrentRoundReview(candidate, employeeId);
              const canEdit = canEmployeeEditReview(existingRound);

              return (
                <div
                  key={candidate._id}
                  className="border-t border-gray-100 dark:border-gray-800 px-5 py-3.5 text-sm text-gray-800 dark:text-gray-200 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{candidate.name}</span>
                    <span className="px-2.5 py-1 bg-[#fff5f3] dark:bg-[#2a1712] text-[#f84525] rounded-full font-semibold text-xs">
                      {formatRound(candidate.interviewStatus)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 break-all">
                    {candidate.email} &middot; {candidate.jobRole}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {existingRound
                        ? canEdit
                          ? "Submitted today"
                          : "Review locked"
                        : candidate.experienceType === "fresher"
                          ? "Fresher"
                          : `${candidate.experience || 0} yrs`}
                    </span>
                    <Button
                      text={existingRound ? (canEdit ? "Edit Review" : "Locked") : "Add Review"}
                      disabled={Boolean(existingRound && !canEdit)}
                      onClick={() => onReview(candidate)}
                    />
                  </div>
                </div>
              );
            })
          )}
        </ScrollCard>
      ) : (
        <ScrollCard
          title="Interview History"
          subtitle="All completed old interviews with date and time."
        >
          {interviewLogs.length === 0 ? (
            <EmptyState text="No interview logs yet." />
          ) : (
            interviewLogs.map((item) => (
              <div
                key={item._id}
                className="border-t border-gray-100 dark:border-gray-800 px-5 py-3.5 text-sm text-gray-800 dark:text-gray-200 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{item.candidateName}</span>
                  <span>Score {item.score}/10</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {item.jobRole || "-"} &middot; {formatRound(item.round)} &middot;{" "}
                  {item.roundType?.replace("_", " ")} &middot; {formatDateTime(item.date)}
                </p>
              </div>
            ))
          )}
        </ScrollCard>
      )}
    </div>
  </div>
);

export default EmployeeCandidatesSection;
