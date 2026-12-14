/*
  Lesson 6: the four "turn a table into a line graph" activities (elephant
  snails, striped conniwinks, yeast, Stevia plants). They are the same
  activity with different data and wording, so each is one configuration
  here, drawn by <LineGraph :graph="...">.

  Each graph:
    tables   one or more data tables ({ rows: [[x, trial1, trial2, trial3]] });
             each table is one line on the graph (series)
    plot     the plotting area in SVG units (760 x 460 viewBox)
    xPos     (index, x) -> SVG x of a table row
    guided   true: choose x, choose y, click where the guides cross
             false: a dotted crosshair follows the pointer; click the point
    cards / slots   the axis drag-drop (slot name -> right card)
    messages        graph-specific wording; see DEFAULT_MESSAGES
    prediction      the "Do the results support..." check afterwards
*/

export function formatNumber(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export const average = (values) =>
  values.reduce((sum, v) => sum + v, 0) / values.length;

const NUMBER_WORDS = { 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven" };
export const numberWord = (n) => NUMBER_WORDS[n] || String(n);

/* Each message is a function of a context { pt, i, n, series, multi, word,
   stage, dx, dy } returning text, or [title, text] for feedback. */
export const DEFAULT_MESSAGES = {
  plotTitle: (c) =>
    (c.multi ? c.series.shortLabel + " · " : "") +
    `Point ${c.i + 1} of ${c.n}: plot (${c.pt.x}, ${formatNumber(c.pt.y)}).`,
  plotText: () => "Plot the point from the table.",
  hint: (c) => {
    const x = c.pt.x;
    const y = formatNumber(c.pt.y);
    if (c.xClose && !c.yClose)
      return ` Your x-position is close. Check the y-value: ${y}.`;
    if (c.yClose && !c.xClose)
      return ` Your y-position is close. Check the x-value: ${x}.`;
    return ` Find ${x} on the x-axis and ${y} on the y-axis. Click where the dotted lines cross.`;
  },
  aria: (c) => `${c.pt.x}, ${formatNumber(c.pt.y)}`,
  pointPlotted: () => [
    "Correct point.",
    " Plot the next point.",
  ],
  connectBegin: (c) => [
    `All ${c.word} data points are plotted.`,
    " Start with the leftmost point.",
  ],
  connectBad: () => [
    "Try again.",
    " Join points next to each other.",
  ],
  connectOk: (c) => [
    "Point connected.",
    " Click a point next to the line.",
  ],
  /* guided style only */
  xWrong: (c) => [
    "Check the x-axis.",
    ` Select ${c.pt.x}.`,
  ],
  yWrong: (c) => [
    "Check the average in the table.",
    ` The y-value for this point is ${formatNumber(c.pt.y)}.`,
  ],
  xRight: () => [
    "Correct x-value.",
    " Follow the vertical dotted line upward, then choose the average count on the y-axis.",
  ],
  yRight: () => [
    "Correct y-value.",
    " Use the vertical and horizontal dotted lines.  Mark the point where they cross.",
  ],
  intersectionMiss: () => [
    "Find the crossing point.",
    " Click where the vertical and horizontal dotted lines intersect.",
  ],
  pointDone: (c) => [
    `Point ${c.i + 1} of ${c.n} plotted.`,
    " Plot the next point.",
  ],
  /* optional */
  seriesDone: null, // [title, text] after a line that is not the last
  connectPrompt: null, // [title, text] for the connect prompt box
  completeHint: null, // short summary of what the finished graph shows
};

/* ---------- shared pieces ---------- */

const linear = (plot) => (index, x) =>
  plot.left + (x / 20) * (plot.right - plot.left);
const evenlySpaced = (centres) => (index) => centres[index];

const singleAverages = (use) => () => [
  "Averages calculated.",
  ` The average numbers are now shown in the last column. Use these to build the line graph.`,
];

function crosshairHint(xUnit, yUnit, closeX, closeY) {
  return (c) => {
    const x = c.pt.x;
    const y = formatNumber(c.pt.y);
    if (c.xClose && !c.yClose)
      return ` Your ${closeX} is close. Check the ${closeY}: ${y}${yUnit}.`;
    if (c.yClose && !c.xClose)
      return ` Your ${closeY} is close. Check the ${closeX}: ${x}${xUnit}.`;
    return ` Find ${x}${xUnit} on the x-axis and ${y}${yUnit} on the y-axis. Click where the dotted lines cross.`;
  };
}

const NEIGHBOUR_TEXT =
  " Check the table headings.";

const SNAIL_UNIT_INTRO =
  "Use the table headings to place the <strong>variables</strong> and <strong>units</strong> on the axes. Counts are per m².";

const LINE_COMPLETE = {
  title: "Line graph complete.",
  text: " You calculated the averages, labelled the axes, plotted all five points, and connected the points into a line.",
};

const LABEL_FIRST = {
  title: "Label the graph first.",
  text: " Use the table headings to decide which variable and unit belong on each axis.",
};

const LINES = ["Student 1", "Student 2", "Student 3"];
const TRIALS = ["Trial 1", "Trial 2", "Trial 3"];

const PLOT = { left: 120, right: 700, top: 40, bottom: 370 };

/* ---------- the four graphs ---------- */

const ELEPHANT_PLOT = { ...PLOT, right: 710, maxY: 10 };

export const ELEPHANT = {
  key: "lineGraph",
  svgId: "lineGraphElephantSvg",
  guided: true,
  workedPlotGuide: true, // first point demonstrates the interaction; later points fade the cues
  plot: ELEPHANT_PLOT,
  axisEnd: { x: 720, y: 30 },
  xLabelX: 420,
  tolerance: 30,
  labelEvery: 1,
  xPos: linear(ELEPHANT_PLOT),
  tables: [
    {
      heading: "Table 1 · Number of elephant snails from low tide to high tide",
      calculateInstruction: "Calculate the average count at each distance.",
      aria: "Elephant snail counts at five distances from the low tide mark",
      xHeader: "Distance from low tide mark (m)",
      groupHeader: "Number of elephant snails",
      trials: LINES,
      rows: [
        [0, 8, 9, 13],
        [5, 5, 7, 6],
        [10, 3, 2, 4],
        [15, 2, 1, 0],
        [20, 0, 0, 0],
      ],
      start: {
        title: "Start with the repeated counts.",
        text: " The graph will use the average number of elephant snails at each distance.",
      },
    },
  ],
  averageMessage: singleAverages("construct"),
  axisIntro: "Distance is <strong>continuous data</strong>, so a line graph can show how counts change. Drag each label and unit to the correct axis.",
  cards: [
    { name: "distance", text: "Distance from low tide mark" },
    { name: "snails", text: "Number of elephant snails" },
    { name: "time", text: "Time" },
    { name: "m", text: "m", unit: true },
    { name: "per-m2", text: "Number per m²", unit: true },
    { name: "cm", text: "cm", unit: true },
  ],
  slots: { xVariable: "distance", xUnit: "m", yVariable: "snails", yUnit: "per-m2" },
  xLabel: "Distance from low tide mark (m)",
  yLabel: "Number of elephant snails per m²",
  graphTitle:
    "Average number of elephant snails from low tide to high tide",
  svgAria:
    "Interactive line graph of average elephant snail count by distance from the low tide mark",
  startFeedback: LABEL_FIRST,
  completeMessage: LINE_COMPLETE,
  axisWrong:
    " Check the table headings.",
  axisRight:
    " Keep going until both axes have a variable and the correct unit choice.",
  axisDone:
    " The independent variable is on the x-axis; the dependent variable is on the y-axis.",
  messages: {
    plotTitle: (c) =>
      `Point ${c.i + 1} of ${c.n}: ${c.pt.x} m and ${formatNumber(c.pt.y)} snails per m²`,
    plotText: (c) => {
      if (c.stage === "x") return c.i === 0 ? "Select 0 m from the low tide mark on the x-axis." : `Now select ${c.pt.x} m on the x-axis.`;
      if (c.stage === "y") return c.i === 0
        ? `Select the average number of elephant snails at ${c.pt.x} m on the y-axis.`
        : `Select the average count at ${c.pt.x} m on the y-axis.`;
      return "Click where the dotted lines cross.";
    },
    xWrong: (c) => [
      "Check the x-axis.",
      ` Select ${c.pt.x} m.`,
    ],
    aria: (c) =>
      `Point at ${c.pt.x} metres and ${formatNumber(c.pt.y)} elephant snails per square metre`,
    completeHint: "The line shows how the average elephant snail count changes from the low tide mark towards the high tide mark.",
  },
  prediction: {
    text: "As the distance from the low tide mark increases, the number of elephant snails decreases. This is because elephant snails can dry out, so they may be more common near the water.",
    answer: "supported",
    correctTitle: "Supported.",
    correctText: " As distance increases from 0 m to 20 m, the average decreases from 10 to 0 elephant snails per m².",
    incorrectTitle: "Look at the trend again.",
    incorrectText:
      " What happens to the average number of elephant snails as distance from the low tide mark increases?",
  },
};

const CONNIWINKS_PLOT = { ...PLOT, maxY: 20 };

export const CONNIWINKS = {
  key: "conniwinks",
  svgId: "lineGraphConniwinksSvg",
  guided: false,
  // Two table-reading reminders, then the student works from the row alone.
  tableGuidePoints: 2,
  plot: CONNIWINKS_PLOT,
  axisEnd: { x: 700, y: 40 },
  xLabelX: 410,
  tolerance: 34,
  labelEvery: 2,
  xPos: linear(CONNIWINKS_PLOT),
  tables: [
    {
      heading: "Table 2 · Number of striped conniwinks from low tide to high tide",
      calculateInstruction: "Calculate the average count at each distance.",
      aria: "Striped conniwinks counts at five distances from the low tide mark",
      xHeader: "Distance from low tide mark (m)",
      groupHeader: "Number of striped conniwinks",
      trials: LINES,
      rows: [
        [0, 2, 4, 0],
        [5, 4, 8, 3],
        [10, 8, 8, 5],
        [15, 23, 13, 12],
        [20, 13, 4, 1],
      ],
      start: {
        title: "Start with the repeated counts.",
        text: " The graph will use the average number of striped conniwinks at each distance.",
      },
    },
  ],
  averageMessage: singleAverages("construct"),
  axisIntro: "Distance is <strong>continuous data</strong>, so a line graph can show how counts change. Drag each label and unit to the correct axis.",
  cards: [
    { name: "distance", text: "Distance from low tide mark" },
    { name: "conniwinks", text: "Number of striped conniwinks" },
    { name: "time", text: "Time" },
    { name: "m", text: "m", unit: true },
    { name: "per-m2", text: "Number per m²", unit: true },
    { name: "cm", text: "cm", unit: true },
  ],
  slots: {
    xVariable: "distance",
    xUnit: "m",
    yVariable: "conniwinks",
    yUnit: "per-m2",
  },
  xLabel: "Distance from low tide mark (m)",
  yLabel: "Number of striped conniwinks per m²",
  graphTitle:
    "Average number of striped conniwinks from low tide to high tide",
  svgAria:
    "Interactive line graph of average striped conniwinks count by distance from the low tide mark",
  startFeedback: LABEL_FIRST,
  completeMessage: LINE_COMPLETE,
  axisWrong: NEIGHBOUR_TEXT,
  axisRight:
    " Keep going until both axes have a variable and the correct unit choice.",
  axisDone:
    " The independent variable is on the x-axis; the dependent variable is on the y-axis.",
  messages: {
    // First independent graph: explain the relationship, not the answer.
    plotText: (c) =>
      c.i === 0
        ? "Plot distance on the x-axis. Plot the average count on the y-axis."
        : "Plot the next point.",
    hint: crosshairHint("", "", "x-position", "y-value"),
    aria: (c) => `${c.pt.x} metres, ${formatNumber(c.pt.y)} striped conniwinks`,
    completeHint: "The line shows how the average conniwink count changes from the low tide mark towards the high tide mark.",
  },
  prediction: {
    text: "Overall, the number of striped conniwinks decreases as distance from the low tide mark increases. This is because striped conniwinks can dry out, so they may be more common near the water.",
    answer: "not-supported",
    correctTitle: "Not supported.",
    correctText: " The average rises from 2 per m² at 0 m to 16 at 15 m, then falls to 6 at 20 m. It increases overall.",
    incorrectTitle: "Look at the whole graph.",
    incorrectText:
      " How does the average count change from 0 m to 20 m?",
  },
};

export const YEAST = {
  key: "yeast",
  svgId: "lineGraphYeastSvg",
  guided: false,
  plot: { ...PLOT, maxY: 30 },
  axisEnd: { x: 700, y: 40 },
  xLabelX: 410,
  tolerance: 34,
  labelEvery: 5,
  xPos: evenlySpaced([170, 290, 410, 530, 650]),
  tables: [
    {
      heading: "Table 3 · Effect of temperature on yeast growth",
      calculateInstruction: "Calculate the average balloon circumference at each temperature.",
      aria: "Balloon circumference at five temperatures across three trials",
      xHeader: "Temperature (°C)",
      groupHeader: "Yeast growth indicator: balloon circumference (cm)",
      trials: TRIALS,
      rows: [
        [10, 7, 7, 4],
        [20, 10, 11, 15],
        [30, 26, 21, 25],
        [40, 21, 14, 19],
        [50, 11, 5, 8],
      ],
      start: {
        title: "Start with the measurements.",
        text: " The graph will show the average balloon circumference at each temperature.",
      },
    },
  ],
  cardClass: "spaced-block",
  averageMessage: singleAverages("build"),
  axisIntro:
    "Temperature is <strong>continuous data</strong>, so a line graph can show how the results change. Drag each label and unit to the correct axis.",
  cards: [
    { name: "temperature", text: "Temperature" },
    { name: "circumference", text: "Balloon circumference" },
    { name: "distance", text: "Distance" },
    { name: "deg", text: "°C", unit: true },
    { name: "cm", text: "cm", unit: true },
    { name: "s", text: "seconds", unit: true },
  ],
  slots: {
    xVariable: "temperature",
    xUnit: "deg",
    yVariable: "circumference",
    yUnit: "cm",
  },
  xLabel: "Temperature (°C)",
  yLabel: "Average balloon circumference (cm)",
  graphTitle: "Effect of temperature on yeast activity",
  svgAria:
    "Interactive line graph of average balloon circumference by temperature",
  startFeedback: LABEL_FIRST,
  completeMessage: LINE_COMPLETE,
  axisWrong: NEIGHBOUR_TEXT,
  axisRight: " Keep going until both axes have a variable and unit.",
  axisDone:
    " Temperature is on the x-axis and balloon circumference is on the y-axis. Now plot the points.",
  messages: {
    plotText: (c) => `Plot the average balloon circumference at ${c.pt.x} °C.`,
    connectPrompt: () => ["Connect the points.", "Click the point at 10 °C."],
    hint: crosshairHint(" °C", " cm", "x-position", "y-value"),
    aria: (c) =>
      `${c.pt.x} degrees Celsius, ${formatNumber(c.pt.y)} centimetres average balloon circumference`,
    completeHint: "Average balloon circumference rises between 10 and 30 °C, then falls between 30 and 50 °C. This suggests yeast activity rises, then falls.",
  },
  prediction: {
    text: "As the temperature increases, the growth of yeast increases. This is because yeast is a living thing, and warmth can help it grow faster.",
    answer: "partly-supported",
    correctTitle: "Partly supported.",
    correctText: " Average balloon circumference rises from 6 cm at 10 °C to 24 cm at 30 °C, then falls to 8 cm at 50 °C. The prediction fits only part of the range.",
    incorrectTitle: "Look at the whole graph.",
    incorrectText:
      " The prediction fits 10–30 °C, but not 30–50 °C. Does it fit all, some or none of the results?",
  },
};

export const PLANTS = {
  key: "plant",
  svgId: "lineGraphPlantsSvg",
  guided: false,
  plot: { ...PLOT, maxY: 30 },
  axisEnd: { x: 700, y: 40 },
  xLabelX: 410,
  tolerance: 34,
  labelEvery: 5,
  xPos: evenlySpaced([160, 260, 360, 460, 560, 660]),
  tables: [
    {
      heading: "Table 4 · Plant height with 100 mL water",
      calculateInstruction: "Calculate the average height for each day.",
      description:
        "Plants 1–3 received <strong>100 mL of water twice per week</strong>.",
      aria: "Plant height under the 100 millilitre watering condition",
      xHeader: "Time (days)",
      groupHeader: "Plant height (cm)",
      trials: ["Plant 1", "Plant 2", "Plant 3"],
      rows: [
        [10, 0, 0, 0],
        [20, 3, 1, 2],
        [30, 8, 5, 5],
        [40, 12, 8, 10],
        [50, 14, 11, 14],
        [60, 17, 12, 16],
      ],
      start: {
        title: "Start with Table 4.",
        text: " Calculate the average height for Plants 1–3 at each time point.",
      },
      label: "100 mL water",
      other: "300 mL",
      // the line drawn from this table
      series: {
        key: "water100",
        label: "100 mL water",
        shortLabel: "100 mL",
        className: "plant-line-100",
        pointClass: "plant-point-100",
        swatch: "plant-water100",
      },
    },
    {
      heading: "Table 5 · Plant height with 300 mL water",
      calculateInstruction: "Calculate the average height for each day.",
      description:
        "Plants 4–6 received <strong>300 mL of water twice per week</strong>.",
      aria: "Plant height under the 300 millilitre watering condition",
      xHeader: "Time (days)",
      groupHeader: "Plant height (cm)",
      trials: ["Plant 4", "Plant 5", "Plant 6"],
      rows: [
        [10, 0, 0, 0],
        [20, 4, 5, 3],
        [30, 12, 11, 10],
        [40, 18, 15, 15],
        [50, 25, 21, 20],
        [60, 31, 28, 25],
      ],
      start: {
        title: "Then use Table 5.",
        text: " Calculate the average height for Plants 4–6 at each time point.",
      },
      label: "300 mL water",
      other: "100 mL",
      series: {
        key: "water300",
        label: "300 mL water",
        shortLabel: "300 mL",
        className: "plant-line-300",
        pointClass: "plant-point-300",
        swatch: "plant-water300",
      },
    },
  ],
  averageMessage: (table, all) =>
    all
      ? ["Averages calculated.", " You are ready to graph both watering conditions."]
      : [
          `The averages are calculated for the ${table.series.shortLabel} condition.`,
          ` Now calculate the ${table.other} condition so both lines can use the same graph.`,
        ],
  axisIntro:
    "Drag each label and unit to the correct axis. Time goes on the x-axis.",
  cards: [
    { name: "time", text: "Time" },
    { name: "height", text: "Plant height" },
    { name: "water", text: "Amount of water" },
    { name: "days", text: "days", unit: true },
    { name: "cm", text: "cm", unit: true },
    { name: "ml", text: "mL", unit: true },
  ],
  slots: { xVariable: "time", xUnit: "days", yVariable: "height", yUnit: "cm" },
  xLabel: "Time (days)",
  yLabel: "Plant height (cm)",
  graphTitle: "Average Stevia plant height over time",
  svgAria:
    "Interactive line graph comparing average Stevia plant height over time under 100 millilitre and 300 millilitre watering conditions",
  initialHint:
    "Label the variables and units before plotting the two watering conditions.",
  startFeedback: {
    title: "Label the graph first.",
    text: " Time belongs on one axis and plant height belongs on the other. The amounts of water will be represented by two different lines.",
  },
  completeMessage: {
    title: "The two-line graph is complete.",
    text: " You plotted and connected the 100 mL and 300 mL results on the same graph.",
  },
  axisWrong:
    " Check the table headings.",
  axisSpecial: {
    water:
      " Time goes on the x-axis. Use one line for each amount of water.",
  },
  axisRight: " Keep going until both axes have a variable and unit.",
  axisDone:
    " Time is on the x-axis and plant height is on the y-axis. The two water amounts will be shown as separate lines.",
  messages: {
    plotText: (c) =>
      c.i === 0
        ? `Plot the first point from Table ${c.series.key === "water100" ? 4 : 5}.`
        : "Plot the next point.",
    hint: crosshairHint(" days", " cm", "time", "plant height"),
    aria: (c) =>
      `${c.series.label}, day ${c.pt.x}, ${formatNumber(c.pt.y)} centimetres average plant height`,
    pointPlotted: (c) => [
      "Correct point.",
      ` Plot the next point for ${c.series.label}.`,
    ],
    connectBegin: (c) => [
      `${c.series.shortLabel} points are plotted.`,
      " Start with the leftmost point.",
    ],
    connectBad: () => [
      "Try again.",
      " Join points next to each other on the same line.",
    ],
    connectOk: (c) => [
      "Point connected.",
      " Click a point next to the line.",
    ],
    seriesDone: () => [
      "100 mL line complete.",
      " Now plot the 300 mL data from Table 5.",
    ],
    connectPrompt: (c) => [
      `Connect the ${c.series.shortLabel} points.`,
      `Click the leftmost ${c.series.shortLabel} point.`,
    ],
    completeHint: "The two lines show how average plant height changes over time.",
  },
  prediction: {
    text: "Plants given more water will grow taller. This is because plants need water to grow.",
    answer: "supported",
    correctTitle: "Supported.",
    correctText: " On day 60, the average height was 28 cm with 300 mL of water and 15 cm with 100 mL. Plants given 300 mL were taller on average from day 20.",
    incorrectTitle: "Compare the two lines again.",
    incorrectText:
      " From day 20, which group has the greater average height?",
  },
};


// Final plant activity: first learn to plot time, then compare a second
// group on a copy of the completed graph. Both use the original data/scale.
const plantGroupTable = (table, group) => ({
  ...table,
  heading: `Table ${group === 1 ? 4 : 5} · Plant height over time (Group ${group})`,
  description: "",
  series: {
    ...table.series,
    label: `Group ${group} · ${table.series.shortLabel}`,
    shortLabel: `Group ${group}`,
  },
});
const plantGroupTables = PLANTS.tables.map((table, i) => plantGroupTable(table, i + 1));

export const PLANT_TIME = {
  ...PLANTS,
  svgId: "lineGraphPlantTimeSvg",
  tables: [plantGroupTables[0]],
  svgAria: "Interactive graph of average Stevia plant height over time for Group 1",
  axisIntro: "Drag each label and unit to the correct axis. Time goes on the x-axis.",
  axisSpecial: { water: "Time goes on the x-axis. Plant height goes on the y-axis." },
  messages: {
    ...PLANTS.messages,
    plotText: (c) => c.i === 0 ? "Plot the first point from Table 4." : "Plot the next point.",
    connectPrompt: () => ["Connect the points.", "Click the leftmost point."],
    completeHint: "Average plant height increased from 0 cm on day 10 to 15 cm on day 60.",
  },
  prediction: null,
};

export const PLANT_COMPARISON = {
  ...PLANTS,
  svgId: "lineGraphPlantComparisonSvg",
  tables: plantGroupTables,
  axesProvided: true,
  carriedSeriesCount: 1,
  graphTitle: "Effect of water amount on average Stevia plant height over time",
  svgAria: "Interactive graph comparing average Stevia plant height over time for Group 1 (100 mL) and Group 2 (300 mL)",
  messages: {
    ...PLANTS.messages,
    plotText: (c) => c.i === 0 ? "Add Group 2's first point from Table 5." : "Plot the next point for Group 2.",
    connectPrompt: () => ["Connect Group 2's points.", "Click Group 2's leftmost point."],
    completeHint: "The two lines show average plant height over time. The key tells you which group each line represents.",
  },
  prediction: {
    ...PLANTS.prediction,
    text: "Plants given 300 mL of water will grow taller than plants given 100 mL. This is because plants need water to grow.",
    correctText: "On day 60, the average height was 28 cm in the 300 mL group and 15 cm in the 100 mL group. The 300 mL group was taller on average from day 20.",
    incorrectText: "From day 20, which group has the greater average height?",
  },
};
