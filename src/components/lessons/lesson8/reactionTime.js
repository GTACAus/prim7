/*
  Lesson 8: the reaction time fair test. Shared by <ReactionTimeTest> (which
  collects the data) and <ReactionGraph> (which graphs it).

  Results are { both: [ms, ms, ms], left: [...], right: [...] }: one list of
  reaction times per condition, in the order the tests were done.
*/
import eyesBoth from "@/assets/lesson8/eyes-both.png";
import eyesLeft from "@/assets/lesson8/eyes-left.png";
import eyesRight from "@/assets/lesson8/eyes-right.png";

// The three conditions (values of the independent variable), in test order.
// title: the banner while it is being tested; how: the instruction under it.
export const CONDITIONS = [
  {
    key: "both",
    label: "Both eyes open",
    short: ["Both eyes", "open"],
    title: "Both eyes open",
    how: "Keep both eyes open.",
    eyes: eyesBoth,
    alt: "Both eyes uncovered",
    colour: "#4f2fe6",
    fill: "#c0adfb",
  },
  {
    key: "left",
    label: "Left eye only",
    short: ["Left eye", "only"],
    title: "Left eye only\nCover your right eye",
    how: "",
    eyes: eyesLeft,
    alt: "A hand covering one eye, the other eye open",
    colour: "#06a866",
    fill: "#66e5bf",
  },
  {
    key: "right",
    label: "Right eye only",
    short: ["Right eye", "only"],
    title: "Right eye only\nCover your left eye",
    how: "",
    eyes: eyesRight,
    alt: "A hand covering the other eye, one eye open",
    colour: "#e07b00",
    fill: "#ffc46b",
  },
];

// Repeats of each condition
export const TESTS = 3;

export const emptyResults = () =>
  Object.fromEntries(CONDITIONS.map((c) => [c.key, []]));

export function average(values) {
  if (!values?.length) return null;
  return Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
}

// Example data used to show a finished bar graph (the conclusion example)
export const EXAMPLE_RESULTS = {
  both: [270, 255, 270],
  left: [250, 236, 252],
  right: [318, 331, 320],
};
