/* ==================================================
   FEEDBACK ROLE
   Maps a feedback variant to the colour role its Feedback box uses:
   green for success, orange for try-again, blue otherwise. The older
   "feedback-success" / "feedback-try-again" names work too.

     feedbackRole("success")            -> "success"  (bg--success / line--success)
     feedbackRole("feedback-try-again") -> "danger"   (bg--danger / line--danger)
     feedbackRole("")                   -> "info"     (bg--info / line--info)
   ================================================== */

const ROLES = {
  success: "success",
  correct: "success",
  "try-again": "danger",
  incorrect: "danger",
  danger: "danger",
  info: "info",
};

export function feedbackRole(variant) {
  const key = String(variant ?? "").replace(/^feedback-/, "");
  return ROLES[key] ?? "info";
}
