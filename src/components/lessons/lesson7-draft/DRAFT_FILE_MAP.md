# Lesson 7 alternative – file map (v9)

Only files inside `src/components/lessons/lesson7-draft/` and `src/views/Lesson7DraftView.vue` are part of the alternative. **Do not modify `lesson7/` or `Lesson7View.vue` when editing this version.**

- `DraftExpedition.vue` — stage UI and interactions for all missions; moved damage observation to Mission 1 stage 2; five stages in Mission 2; Mission 3 layout.
- `draftExpedition.js` — mission stages, checklist rules, fair-test diagram options, animal answers and state defaults.
- `DraftDrawingExplore.vue` — exploratory ramp fair-test diagram, unmarked written observation.
- `DraftDiagramDecisions.vue` — original progressive three-jar diagram builder; 4 choices with feedback.
- `DraftRustResults.vue` — reasoned prediction, 24-hour reveal, observation, application choice and chemistry note.
- `SidePanels/DraftSciencePanel.vue` — fair-test diagram checklist from Stage 2-3; animal checklist for Missions 3–4.
- `DraftUnknownSpecies.vue` — Mission 4 sonar/drawing experience, awaiting further educator decisions.
- `DraftFieldGuide.vue`, `DraftMissionStage.vue`, `DraftWindowHeader.vue`, `SidePanels/` — independent UI components.
- `assets/DraftMarineScientists.svg` — scientist illustration displayed by `Lesson7DraftView.vue`.

Old `DraftCameraInspection.vue` is no longer used; its observation was merged into Mission 1 stage 2. It is intentionally absent from v9. Keep the existing `src/main.js` route as-is.
