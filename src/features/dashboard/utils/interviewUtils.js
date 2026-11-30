import { roundLabels } from "../../candidates/candidateInterview";

export const formatRound = (round) => roundLabels[round] || String(round || "").replace("_", " ");

export const getMyCurrentRoundReview = (candidate, employeeId) =>
  candidate.interviewRounds?.find(
    (round) =>
      round.round === candidate.interviewStatus &&
      String(round.interviewerEmployee || "") === String(employeeId || "")
  );

export const canEmployeeEditReview = (round) => {
  if (!round?.date) return true;
  const reviewedDate = new Date(round.date);
  const today = new Date();
  return (
    reviewedDate.getFullYear() === today.getFullYear() &&
    reviewedDate.getMonth() === today.getMonth() &&
    reviewedDate.getDate() === today.getDate()
  );
};
