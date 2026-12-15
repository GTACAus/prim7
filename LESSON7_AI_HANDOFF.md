# PRIM7 Lesson 7 — AI Handoff

**Updated:** 15 December 2026  
**Status:** Two parallel versions. The alternative is **UNAPPROVED** and exists for staff comparison.  
**Purpose:** Prevent future AI assistants, developers and collaborators from mixing the production lesson with the experimental draft.

## 1. Which version is which?

| Version | Files | Role |
|---|---|---|
| **Original Lesson 7** | `src/components/lessons/lesson7/` and `src/views/Lesson7View.vue` | Existing/main lesson. Keep unchanged unless the user specifically requests changes to it. |
| **Lesson 7 Draft** | `src/components/lessons/lesson7-draft/` and `src/views/Lesson7DraftView.vue` | Independent alternative demonstrating *proposed* pedagogical changes for Jacinta/staff review. NOT approved for the original. |

The draft uses **`Draft`-prefixed Vue filenames**, e.g. `DraftExpedition.vue`, `DraftMissionStage.vue`, `DraftCameraInspection.vue`. Its stage data lives in `draftExpedition.js`. The draft preview route module is `src/router/preview/lesson7DraftRoute.js`, with preview URL `/lesson7-draft` once registered in the app router.

**Important:** Original and draft components are separately copied; do not assume that edits to one automatically update the other. They **do share** some global Vue components, media, worksheets and app styles: changing those shared dependencies can affect both.

## 2. Why is there a draft?

The original Lesson 7 had an earlier usability/simplicity pass (shorter instructions, clearer activity transitions, improved navigation and sonar interaction). A subsequent educational-officer feedback meeting generated *possible* deeper changes around explicit teaching, scientific drawings, rust prevention, student scaffolding and lesson flow. Rather than overwrite the existing lesson before Jacinta decides, the user asked for a separate comparison version.

The draft currently demonstrates:
- **Mission 2 camera inspection:** undamaged-camera illustration vs damaged footage, open observation, optional hint.
- **Mission 2 rust:** a **prevention** rationale, rather than an unexplained magical repair.
- **Scientific drawing:** comparison/worked example moved **before** symbol and label practice.
- **Mission 2 worksheet:** drawing activity kept; photo upload skipped in this draft path.
- **Mission 2 resolution:** replacement camera with sealed housing, rather than claiming the jar experiment repaired the original.
- **Mission 3–4:** optional scaffolding for unfamiliar fish/deep-sea drawing; existing sonar and photo interactions largely retained.

**Scientific caution:** Steel wool in different conditions is a model investigation, *not* evidence that putting an underwater camera in oil is an appropriate real-world fix.

**Not agreed / not implemented:** Merging or deleting all symbol/label stages; replacing the rust experiment with a rust-removal experiment; obtaining an actual original-camera photo; switching every multiple-choice item to writing; Lesson 5 bar-graph changes. These require staff discussion, timing checks or further assets.

## 3. Strict editing rules for future AI assistants

1. **First establish the target:** "Original Lesson 7", "Lesson 7 Draft", or "compare both". If unclear, ask **which version** before editing.
2. **Never overwrite `lesson7/` with `lesson7-draft/`,** or vice versa. Keep imports, components, CSS selectors, route names and progress storage isolated.
3. **Treat draft ideas as proposals, not approved decisions.** Do not merge them into the original without explicit user instruction about the approved stage/feature.
4. **When porting an approved change**, compare the current files, transfer only the specified logic and UI, and report which files changed. Do not wholesale replace the original.
5. **Give patches that preserve the `src/` hierarchy** and include only intended modified/new files. Explicitly state which version each patch targets.
6. **Keep the student experience concise:** simple instructions, visual modelling, meaningful immediate feedback, and no needless duplicate text. Maintain scientific accuracy and age-appropriate scaffolding.
7. **Do not assume this handoff describes the user's latest working code forever.** Re-inspect the user's most recent ZIP/source before modifying anything.

## 4. Technical separation

- Original progress key (in provided baseline): `prim7:lesson7`.
- Draft progress key: `prim7:lesson7:draft:v1`.
- Draft has no call to mark the *original* Lesson 7 complete.
- Draft route: `/lesson7-draft` (route registration may need manual integration).
- Shared assets (not duplicated): images/videos/worksheets and common app infrastructure.
- Full browser integration has **not** been verified in the complete application. Do not assume it works solely from syntax/structure checks.

## 5. Supporting documents already in the draft

Within `src/components/lessons/lesson7-draft/`:
- `DRAFT_FILE_MAP.md` — identifies copied, modified and new components.
- `DRAFT_DECISIONS.md` — maps proposed changes to stages and records open review questions.
- `DRAFT_MANIFEST.json` — machine-readable draft identity, route and storage key.

## 6. Example instructions for a future AI

- **Edit draft only:** "Please work on `src/components/lessons/lesson7-draft/` and `Lesson7DraftView.vue`. Leave the original alone."
- **Edit original only:** "Please work on `src/components/lessons/lesson7/` and `Lesson7View.vue`. Leave the draft alone."
- **Merge approved changes:** "Jacinta has approved [named change / stage ID]. Compare the draft and original, and port **only** that change into the original."

**Decision authority:** The alternative exists for comparison, not as an automatically adopted or final teaching decision.
