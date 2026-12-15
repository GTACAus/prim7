# Lesson 7 alternative — file map

| File | Responsibility |
|---|---|
| `DraftExpedition.vue` | Mission stage screens, student navigation, local progress, UI styles |
| `draftExpedition.js` | Mission config, four scientific-diagram decision questions, species data |
| `DraftDiagramDecisions.vue` | Mission 2 stage 4, photograph-and-diagram decisions with immediate feedback |
| `DraftCameraInspection.vue` | Mission 2 camera comparison and written observation |
| `DraftMissionStage.vue` | Stage wrapper, high-contrast CHECK feedback and prompts |
| `DraftUnknownSpecies.vue`, `DraftFieldGuide.vue` | Deep sea and field guide |
| `DraftWindowHeader.vue` | Window headers |
| `SidePanels/DraftMissionPanel.vue`, `DraftSciencePanel.vue`, `DraftSidePanel.vue` | Mission navigation and control panel |
| `src/views/Lesson7DraftView.vue` | Separate Vue page that mounts `DraftExpedition.vue` |

Removed from this alternative: obsolete `DraftRustSymbolMatch.vue`, `DraftRustDiagram.vue`, `DraftScientificLabelExample.vue`, `DraftDrawingUpload.vue`, and the separate `src/router/preview/` helper. No original lesson files are included in this package.

**Only modify files in the alternative path unless asked otherwise.**
