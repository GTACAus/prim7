/* ==================================================
   FEEDBACK ROLE
   Maps a feedback variant ("success", "try-again" or "") to the colour role
   its Callout uses: green for success, orange for try-again, blue otherwise.

     feedbackRole("success")   -> "success"  (bg--success / line--success)
     feedbackRole("try-again") -> "danger"   (bg--danger / line--danger)
     feedbackRole("")          -> "info"     (bg--info / line--info)
   ================================================== */

const ROLES = { success: "success", "try-again": "danger" };

export function feedbackRole(variant) {
  return ROLES[variant] ?? "info";
}
