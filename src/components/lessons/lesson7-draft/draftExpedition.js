/*
  Lesson 7 (Expedition Log): the missions and their stages, the animals of
  the final mission and the field guide, and the scientific-symbol rounds
  of Mission 2. <Expedition> plays through missionConfig one stage at a
  time.

  Stage types (what CHECK validates):
    read             nothing to do; CHECK reveals successMessage (if any).
                     autoComplete: true marks it done as soon as it opens
    reflection       student writes an observation; not automatically graded
    short-answer     something typed in state.selections[selectionKey]
    multiple-choice  one pick (state.selections[selectionKey]) must equal answer
    item-match       every scientific-symbol round matched
    dragdrop         every label on the right line end
    button-reveal    the button has been pressed
    text-response    every frogfish label typed (the lure is given)
    finale           Mission 4's sonar -> observe -> drawing, drawing ticked
*/
import { asset } from "@/utils/asset.js";

export const missionConfig = [
  {
    id: "mission-1",
    title: "Briefing",
    nav: { number: "01", title: "Mission 1", subtitle: "Briefing" },
    stages: [
      {
        id: "m1-exploration",
        label: "Explore the deep sea",
        type: "read",
        autoComplete: true,
        prompt: "Explore the deep sea. Press <strong>NEXT</strong> when ready.",
      },
      {
        id: "m1-failure",
        label: "When cameras fail",
        type: "short-answer",
        selectionKey: "backupAnswer",
        prompt: "Write one idea, then press <strong>CHECK</strong>.",
        tryAgainMessage: "Write an answer first.",
        successTitle: "Good thinking!",
        successMessage: "Scientists can use notes and drawings if cameras fail.",
      },
    ],
  },
  {
    id: "mission-2",
    title: "Rust Investigation",
    nav: { number: "02", title: "Mission 2", subtitle: "Rust Investigation" },
    stages: [
      {
        id: "m2-rust-alert",
        label: "Compare the cameras",
        type: "reflection",
        selectionKey: "cameraInspection",
        prompt: "What changed? Write one observation, then select SHOW EXAMPLE.",
        tryAgainMessage: "Write what you notice first (at least 10 characters).",
        successTitle: "Compare with the evidence",
        successMessage: "The footage shows rust on the casing and damage to the lens. Did you notice both? Your answer was not automatically marked.",
      },
      {
        id: "m2-rust-experiment",
        label: "Why test rust?",
        type: "read",
        autoComplete: true,
        prompt: "Compare the three jars. What might help prevent rust?",
      },
      {
        id: "m2-choose-scientific-drawing",
        label: "Which drawing helps scientists?",
        type: "multiple-choice",
        selectionKey: "rustScientificDrawing",
        answer: "option-2",
        prompt: "Which diagram best explains how to repeat the test?",
        successMessage: "Option B records the equipment and key details. It is information, not art skills, that matters.",
        tryAgainMessage: "Look for simple shapes and labels that explain what is in each jar.",
      },
      {
        id: "m2-diagram-decisions",
        label: "Make a diagram clear",
        type: "item-match",
        prompt: "Make four decisions about how to show the experiment.",
        successMessage: "Simple shapes and clear labels help others understand the test.",
      },
      {
        id: "m2-rust-results",
        label: "Check the results",
        type: "short-answer",
        selectionKey: "rustConclusion",
        prompt: "Which jar had the most rust? Which had the least?",
        tryAgainMessage: "Write your conclusion first.",
        successTitle: "Results",
        successMessage: "Saltwater caused the most rust. Oil showed the least. Keeping water off metal helps protect it.",
      },
      {
        id: "m2-camera-fixed",
        label: "Back in the water",
        type: "button-reveal",
        prompt: "Press <strong>GO TO SHALLOW WATERS</strong> to continue.",
      },
    ],
  },
  {
    id: "mission-4",
    title: "Shallow-Water Camera Trials",
    nav: { number: "03", title: "Mission 3", subtitle: "Shallow-Water Camera Trials" },
    stages: [
      {
        id: "m4-identify",
        label: "Spot the fish",
        type: "multiple-choice",
        selectionKey: "shallowFish1",
        answer: "rudd",
        prompt: "Which fish did the camera spot?",
        successMessage: "You identified the fish! Next, try scientific drawings.",
        tryAgainMessage: "Compare its body, fins and markings. Try again.",
      },
      {
        id: "m4-clownfish",
        label: "Choose a scientific drawing",
        type: "multiple-choice",
        selectionKey: "clownfishDiagram",
        answer: "scientific",
        prompt: "Which drawing best shows the clownfish's features?",
        successMessage: "Simple lines make features easy to see. Next, add labels.",
        tryAgainMessage: "Look for clear outlines and labels, without shading.",
      },
      {
        id: "m4-batfish-labels",
        label: "Label the batfish",
        type: "dragdrop",
        selectionKey: "batfishLabels",
        prompt: "Drag each label to the correct body part.",
        successMessage: "Great! Now label another fish without a word bank.",
        tryAgainMessage: "Follow each line to the body part it points to.",
      },
      {
        id: "m4-frogfish-labels",
        label: "Label the frogfish",
        type: "text-response",
        prompt: "Write a label for each body part. No word bank this time!",
        successMessage: "Compare your labels with the example, then press NEXT.",
      },
    ],
  },
  {
    id: "mission-5",
    title: "Unknown Species",
    nav: { number: "04", title: "Mission 4", subtitle: "Unknown Species Detected" },
    stages: [
      { id: "m5-finale", label: "Explore the deep sea", type: "finale" },
      {
        id: "m5-identify",
        label: "Can your partner identify it?",
        type: "multiple-choice",
        selectionKey: "species",
        prompt: "Show your drawing to a partner. Ask them to pick the animal.",
        successMessage: "Your drawing helped identify the animal! Explore the field guide.",
        tryAgainMessage: "Look closely at the shape. Try another animal.",
      },
      {
        id: "m5-field-guide",
        label: "Deep-Sea Field Guide",
        type: "read",
        prompt: "Choose an animal to discover how it survives.",
      },
    ],
  },
];

/* How many animals the "Which animal did you see?" stage offers. */
export const SPECIES_OPTION_COUNT = 6;

export function createFreshState() {
  return {
    started: false,
    teacherMode: false, // set by the teacher menu's "Show all sections"
    currentMissionIndex: 0,
    currentStageIndex: 0,
    unlockedMissionIndex: 0,
    unlockedStageIndices: [0, 0, 0, 0],
    completedMissions: [false, false, false, false],
    completedStages: {},
    seenMissionIntros: [], // missions whose "new mission unlocked" video has played
    selections: {
      diagramDecisions: { index: 0 },
      cameraInspection: "",
      rustScientificDrawing: "",
      rustConclusion: "",
      backupAnswer: "",
      shallowFish1: "",
      clownfishDiagram: "",
      batfishLabels: {},
      frogfishLabels: {},
      shallowWatersPressed: false,
      species: "",
    },
    mission5: {
      phase: "sonar", // sonar -> tracking -> observe -> capture -> drawing
      speciesId: "",
      skippedSpeciesIds: [],
      optionIds: [],
      contactId: "",
      observeEnded: false,
      drawingFinished: false,
    },
  };
}

/* Rules shown in the Checklist panel (visual reference only). */
export const SCIENCE_CHECK_RULES = [
  "Use simple lines",
  "Show key features",
  "Avoid shading",
  "Add clear labels",
];

/* The frogfish leader lines students label in their own words. "given"
   is filled in for them (they have not met a lure before); "example" is
   the label shown in the comparison example afterwards. */
export const FROGFISH_LABELS = [
  {
    key: "caudal-fin",
    example: "Tail",
    left: "1.6%",
    top: "28.0%",
    width: "19%",
    aria: "Label the fin at the back of the frogfish",
  },
  {
    key: "dorsal-fin",
    example: "Dorsal fin",
    left: "17.0%",
    top: "11.9%",
    width: "20%",
    aria: "Label the fin along the top of the frogfish",
  },
  {
    key: "lure",
    example: "Lure",
    given: "Lure",
    left: "80.0%",
    top: "7.7%",
    width: "19%",
    aria: "The frogfish lure (already labelled)",
  },
  {
    key: "eye",
    example: "Eye",
    left: "79.0%",
    top: "45.2%",
    width: "20%",
    aria: "Label the frogfish eye",
  },
  {
    key: "mouth",
    example: "Mouth",
    left: "82.0%",
    top: "68.4%",
    width: "18%",
    aria: "Label the frogfish mouth",
  },
  {
    key: "pectoral-fin",
    example: "Pectoral fin",
    left: "2.0%",
    top: "90.7%",
    width: "20%",
    aria: "Label the frogfish pectoral fin",
  },
];

/* ==================================================
   ANIMALS
   Each id doubles as the file name:
     static image     = public/images/lesson7/mission5/<id>.<ext>
     observation gif  = public/images/lesson7/mission5/animations/<id>.gif
   Frogfish and sawshark are left out of the final-mission pool: the
   storyboard flags them as borderline for the deep-sea framing.
   ================================================== */

export const MISSION5_OBSERVE_SECONDS = 5;

export const staticSrc = (species) =>
  asset("images/lesson7/mission5/") + species.id + "." + species.ext;
export const gifSrc = (species) =>
  asset("images/lesson7/mission5/animations/") + species.id + ".gif";

// guideText is what the field guide shows: one fact per array entry
// (a plain string is split into one fact per sentence)
export const mission5SpeciesPool = [
  {
    id: "goblin-shark-3",
    ext: "png",
    name: "Goblin Shark",
    scientificName: "Mitsukurina owstoni",
    note: "A deep-sea shark found at depths of around 270 m and deeper.",
    guideText: [
      "Deep underwater, there is very little sunlight.",
      "The goblin shark has a long snout with special sensors. These sensors help it detect tiny electrical signals from nearby animals, even in the dark.",
      "When prey is close, the shark can push its jaws forwards to catch it.",
      "Its long snout and special jaws help it find and catch food in dark water.",
    ],
  },

  {
    id: "dumbo-octopus-2",
    ext: "png",
    name: "Dumbo Octopus",
    scientificName: "Grimpoteuthis species",
    note: "Some dumbo octopus species live at depths of several thousand metres.",
    guideText:
      "The dumbo octopus lives in deep water, where pressure is enormous and food may be scarce. It flaps two ear-like fins to swim and spreads the webbing between its arms to move and catch small animals. Its mostly water-filled body has no large gas-filled spaces for pressure to squeeze. Gentle swimming can also help it conserve energy. Unlike a fast-moving reef hunter, it can travel slowly through the deep ocean.",
  },

  {
    id: "sea-pig-2",
    ext: "png",
    name: "Sea Pig",
    scientificName: "Scotoplanes globosa",
    note: "A deep-ocean sea cucumber commonly found around 1,000 m and deeper.",
    guideText: [
      "Sea pigs are sea cucumbers that live on the deep ocean floor.",
      "They use tiny feet to move across the muddy seafloor. They also use special tentacles to collect tiny pieces of dead plants and animals.",
      "Much of this food falls from the ocean above. This falling food is called marine snow.",
      "Sea pigs live where there is no sunlight and very little food. They survive by collecting food from the seafloor instead of hunting other animals.",
    ],
  },

  {
    id: "sea-angel-2",
    ext: "png",
    name: "Sea Angel",
    scientificName: "Clione limacina",
    note: "A swimming sea slug found from near the surface into deep water.",
    guideText:
      "A sea angel is not a fish: it is a swimming sea slug. Its nearly transparent body can be hard for predators to spot in dim water, while two wing-like fins help it swim. It hunts tiny swimming snails called sea butterflies and uses hidden hooks to pull them from their shells. Sea angels occur from near the surface into deep water, but this does not mean every sea angel travels up and down each day.",
  },

  {
    id: "pink-seethrough-fantasia-2",
    ext: "png",
    name: "Pink Seethrough Fantasia",
    scientificName: "Enypniastes eximia",
    note: "A deep-sea swimming sea cucumber found at depths of over 1,000 m.",
    guideText: [
      "The pink see-through fantasia is a type of sea cucumber that can swim.",
      "Its body is see-through, so we can see its digestive system inside!",
      "It rests on the seafloor and collects food from the mud. It then uses wide flaps on its body to swim to a new feeding spot.",
      "When it feels threatened, it can make light and may release glowing pieces of its skin.",
      "Scientists think the glowing skin may confuse predators or distract them from the sea cucumber.",
    ],
  },

  {
    id: "blobfish-2",
    ext: "png",
    name: "Blobfish",
    scientificName: "Psychrolutes marcidus",
    note: "Found at depths of roughly 600–1,200 m.",
    guideText: [
      "The blobfish lives deep in the ocean, where the water pressure is much stronger than near the surface.",
      "Its body is soft and jelly-like. It also has no air-filled sac inside its body, which helps it live under high water pressure.",
      "Its body helps it float without using much energy. This is useful because food is hard to find deep underwater.",
      "The blobfish's famous droopy face mostly appears when it is brought up to the surface.",
    ],
  },

  {
    id: "barreleye-fish-2",
    ext: "png",
    name: "Barreleye Fish",
    scientificName: "Macropinna microstoma",
    note: "A deep-water fish commonly found around 600–800 m in the twilight zone.",
    guideText: [
      "The barreleye fish has a clear covering over its head. Inside are two large, green eyes.",
      "It lives deep underwater, where there is very little light. Its eyes usually point upwards to look for food swimming above.",
      "The fish can also turn its eyes forwards when it is ready to eat.",
      "Its eyes are very good at seeing in dark water.",
      "The two small dark spots near its mouth are not eyes. They are used to smell things in the water!",
    ],
  },

  {
    id: "deepsea-anglerfish-2",
    ext: "png",
    name: "Deep-sea Anglerfish",
    scientificName: "Melanocetus johnsonii",
    note: "Deep-sea anglerfish live in dark ocean waters, with different species occupying different depths.",
    guideText: [
      "Many female deep-sea anglerfish have a long fin with a glowing lure. This lure is used to attract food.",
      "In many types of anglerfish, tiny bacteria help make the light.",
      "Small animals are attracted to the glowing light and swim closer. The anglerfish then catches them with its large mouth and sharp teeth.",
      "Waiting for food to come close helps the anglerfish save energy because food is hard to find deep underwater.",
      "The glowing light helps the anglerfish catch food. It does not come from sunlight.",
    ],
  },

  {
    id: "flapjack-octopus-2",
    ext: "png",
    name: "Flapjack Octopus",
    scientificName: "Opisthoteuthis californiana",
    note: "How deep can flapjack octopuses live? Scientists have found different kinds from about 130 metres to over 2,000 metres down.",
    guideText: [
      "The flapjack octopus has skin between its arms and small fins that help it swim and slowly move down to the seafloor.",
      "It can spread its arms out flat, like a pancake, to search the mud for small animals to eat.",
      "Its body looks bright orange under a camera light. But deep underwater, red and orange colours look very dark because sunlight cannot reach that far down.",
      "Its dark colour helps it hide from other animals.",
    ],
  },

  // { id: "lumpfish", ext: "jpg", name: "Lumpfish", note: "Some are found at depths reaching about 1,700 m." },
  // { id: "predatory-sea-anemone", ext: "jpg", name: "Predatory Sea Anemone", note: "Deep-sea anemones can occur at depths of several thousand metres." },

  {
    id: "telescopefish",
    ext: "png",
    name: "Telescope Fish",
    scientificName: "Gigantura chuni",
    note: "A deep-water fish with large, tube-shaped eyes.",
    guideText: [
      "The telescope fish often swims with its body pointing upwards. Its large, tube-shaped eyes look towards the water above.",
      "It lives deep underwater, where there is very little light. Its eyes help it spot the shapes of animals swimming above.",
      "It has a very wide mouth that allows it to swallow fish that are quite large compared to its own body.",
      "Its large eyes help it find food, even in deep water where there is very little sunlight.",
    ],
  },

  {
    id: "fangtooth",
    ext: "png",
    name: "Fangtooth",
    scientificName: "Anoplogaster cornuta",
    note: "A deep-sea fish with unusually large, sharp teeth.",
    guideText: [
      "The fangtooth has small eyes, a large mouth and very long, sharp teeth for catching fish.",
      "Its two longest lower teeth fit into special pockets in the roof of its mouth.",
      "It also has a special line along its body that helps it feel movements in the water when it is too dark to see clearly.",
      "Some fangtooth swim closer to the surface at night to find food. This shows that deep-sea animals can move between different depths.",
    ],
  },
];

export const shallowGuideSpecies = [
  {
    id: "clownfish",
    ext: "png",
    name: "Clownfish",
    scientificName: "Amphiprion ocellaris",
    note: "Lives among sea anemones on shallow coral reefs.",
    guideText: [
      "Clownfish live on shallow, sunny reefs. They hide in the stinging tentacles of sea anemones.",
      "A special coating on their skin stops the stings. The anemone keeps them safe from animals that want to eat them.",
      "This is called symbiosis. Two different animals live together and help each other.",
      "In the sun, the orange and white stripes are easy to see. But the safest place is hiding in the tentacles.",
    ],
  },

  {
    id: "parrotfish",
    ext: "jpg",
    name: "Parrotfish",
    scientificName: "Scarus species",
    note: "Uses its beak-like teeth to scrape algae from reefs.",
    guideText:
      "Sunlight helps algae grow on shallow reefs. Parrotfish have strong teeth joined into a beak, which they use to scrape algae from rocks and coral. Some species also bite into hard reef material, grind it up and produce sand. By feeding on algae, parrotfish can help stop it from covering living corals. The shape of their mouth tells us a lot about what they eat.",
  },

  {
    id: "butterflyfish",
    ext: "jpg",
    name: "Butterflyfish",
    scientificName: "Chaetodon species",
    note: "Its flattened body helps it swim around coral.",
    guideText:
      "Coral reefs have narrow gaps and many places to hide. A butterflyfish's thin, flattened body helps it turn and move between coral branches. Many butterflyfish have small, pointed mouths for picking tiny animals or coral polyps from the reef. Their colours and markings are easier to see in shallow sunlight than in the deep ocean. Their body shape and mouth are clues to where they live and how they feed.",
  },

  {
    id: "bluetang",
    ext: "jpg",
    name: "Blue Tang",
    scientificName: "Paracanthurus hepatus",
    note: "Lives on coral reefs and has a sharp spine near its tail.",
    guideText:
      "Blue tangs live on bright tropical reefs. Their flattened bodies help them move around coral, and a sharp spine near the tail helps defend them against predators. They eat algae and other small food found around the reef, where sunlight supports algae growth. Their bright blue colour stands out to us in shallow water, but their body shape, feeding mouth and tail spine are equally important survival features.",
  },
];

export const travellerGuideSpecies = [
  {
    id: "lanternfish",
    ext: "png",
    name: "Lanternfish",
    scientificName: "Family Myctophidae",
    note: "Many move towards the surface at night to feed.",
    guideText: [
      "Lanternfish spend the day in deep, dark water. At night, they swim closer to the surface to eat tiny animals called zooplankton.",
      "Swimming at night helps them hide from animals that hunt using their eyes.",
      "Lanternfish have special parts on their bodies called photophores that make light.",
      "Some lights help lanternfish hide from predators swimming below them. Other lights may help them find and recognise other lanternfish.",
    ],
  },

  {
    id: "humboldt-squid",
    ext: "png",
    name: "Humboldt Squid",
    scientificName: "Dosidicus gigas",
    note: "Often travels between deep and shallow water.",
    guideText: [
      "Humboldt squid are hunters with large eyes and two long tentacles. They use their tentacles to catch fish and other animals.",
      "They often swim in deep water during the day and move closer to the surface at night to find food.",
      "Humboldt squid have special skin cells called chromatophores that help them quickly change colour from red to pale.",
      "Scientists think squid use these colour changes to send messages to each other.",
      "Their bodies and behaviours help them survive in different parts of the ocean.",
    ],
  },

  {
    id: "sunfish",
    ext: "png",
    name: "Ocean Sunfish",
    scientificName: "Mola mola",
    note: "Visits the surface but also dives hundreds of metres.",
    guideText:
      "The ocean sunfish has a huge, flattened body and no ordinary tail fin. Instead, it swims by moving the tall fins on its top and bottom. Although it is often seen near the sunny surface, it also makes deep dives to find jelly-like prey. Returning to warmer surface water may help it warm up after a cold dive. Unlike some fish that migrate every night, sunfish move between depths as they search for food.",
  },
];

export const guideGroups = [
  {
    title: "01 // Shallow Waters",
    species: shallowGuideSpecies,
  },
  {
    title: "02 // Ocean Travellers",
    species: [
      ...travellerGuideSpecies,
      mission5SpeciesPool.find((s) => s.id === "sea-angel-2"),
    ],
  },
  {
    title: "03 // Deep Sea",
    species: mission5SpeciesPool.filter((s) => s.id !== "sea-angel-2"),
  },
];

export const ALL_SPECIES = [
  ...mission5SpeciesPool,
  ...shallowGuideSpecies,
  ...travellerGuideSpecies,
];

/* ==================================================
   MISSION 2: DIAGRAM DECISIONS
   A scientific diagram communicates, rather than rewards artistic ability.
   Each round compares representations of the ACTUAL three-jar test.
   Feedback explicitly focuses on labels and reproducibility, not line style.
   These inline SVG illustrations need no additional project assets.
   ================================================== */
const svg = (body) => `<svg viewBox="0 0 270 125" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
const jar = (x, { liquid = false, label = '', wool = false, lid = false, decorative = false, color = '' } = {}) => {
  const stroke = decorative ? '#84a4c8' : '#24475b';
  return `<g stroke="${stroke}" stroke-width="3" fill="none" stroke-linejoin="round">
    <path d="M${x} 25V100H${x + 62}V25"/>
    ${lid ? `<path d="M${x - 3} 20H${x + 65}V26H${x - 3}Z"/>` : ''}
    ${liquid ? `<path d="M${x + 2} 57H${x + 60}" stroke="#3c9cc1"/>` : ''}
    ${color ? `<path d="M${x + 2} 58H${x + 60}V98H${x + 2}Z" fill="${color}" stroke="none" opacity=".45"/>` : ''}
    ${wool ? `<path d="M${x + 13} 87q7 -18 15 0q7 -19 16 0q7 -16 8 4q-2 16 -19 7q-19 8 -20 -11z" stroke="#35434c" stroke-width="2"/>` : ''}
  </g>${label ? `<text x="${x + 31}" y="117" text-anchor="middle" fill="#17394e" font-size="13" font-weight="700">${label}</text>` : ''}`;
};
const trio = (settings = [{}, {}, {}]) => svg([14,104,194].map((x, i) => jar(x, settings[i])).join(''));
const blanks = trio([{ liquid: true }, { liquid: true }, { liquid: true }]);
const namedLiquids = trio([
  { liquid: true, label: 'Water' },
  { liquid: true, label: 'Saltwater' },
  { liquid: true, label: 'Oil' },
]);
const woolTrio = (labelled, neat = false) => svg([14,104,194].map(x => {
  const shape = neat
    ? `<ellipse cx="${x + 31}" cy="83" rx="21" ry="11" fill="none" stroke="#35434c" stroke-width="2"/>`
    : `<path d="M${x + 12} 84q12 -28 23 0q7 -25 15 1q11 19 -13 16q-28 4 -25 -17" fill="none" stroke="#35434c" stroke-width="2.5"/>`;
  return jar(x, { liquid: true }) + shape;
}).join('') + (labelled ? `<text x="135" y="119" text-anchor="middle" font-size="14" fill="#1a3d51" font-weight="800">Steel wool (in each jar)</text>` : ''));
const lids = (labels = false, decorative = false) => svg([14,104,194].map(x => jar(x, { lid: true, decorative })).join('') + (labels ? `<path d="M165 13L134 22" stroke="#194663" stroke-width="2" fill="none"/><text x="172" y="13" fill="#194663" font-size="14" font-weight="800">Lid</text>` : ''));

export const DIAGRAM_DECISIONS = [
  {
    id: 'jars',
    question: 'Which diagram clearly shows all three jars?',
    cue: 'The goal is to record the setup, not make a beautiful picture.',
    success: 'Three simple outlines communicate the jars without extra detail.',
    tryAgain: 'We need to show all three jars clearly. Think about what is essential.',
    options: [
      { id: 'one', name: 'One jar only', svg: svg(jar(104)) },
      { id: 'three', name: 'Three simple jars', svg: trio(), correct: true },
      { id: 'shapes', name: 'Three coloured shapes', svg: svg('<circle cx="45" cy="64" r="25" fill="#a8d9fa"/><circle cx="135" cy="64" r="25" fill="#f6c68a"/><circle cx="225" cy="64" r="25" fill="#a8e5d1"/>') },
    ],
  },
  {
    id: 'liquids',
    question: 'How can we tell which liquid is in each jar?',
    cue: 'A water line alone does not identify the liquid.',
    success: 'Yes. You can draw the line in different ways. The words tell us what each liquid is.',
    tryAgain: 'A line or colour could mean many things. The liquids need labels.',
    options: [
      { id: 'line', name: 'Lines only', svg: blanks },
      { id: 'names', name: 'Lines and labels', svg: namedLiquids, correct: true },
      { id: 'colour', name: 'Colours only', svg: trio([{ color:'#aedaf7'}, { color:'#d0defb'}, { color:'#f4d27c'}]) },
    ],
  },
  {
    id: 'steel-wool',
    question: 'How can someone tell this scribble is steel wool?',
    cue: 'There is no single correct way to draw its shape.',
    success: 'Exactly. A rough drawing is fine. Labelling it “steel wool” tells others what it means.',
    tryAgain: 'The exact squiggle is not the point. What tells the reader it is steel wool?',
    options: [
      { id: 'rough', name: 'Rough shapes only', svg: woolTrio(false) },
      { id: 'label', name: 'Simple shapes, labelled', svg: woolTrio(true), correct: true },
      { id: 'neat', name: 'Neat shapes only', svg: woolTrio(false, true) },
    ],
  },
  {
    id: 'lids',
    question: 'How do we show that these rectangles are lids?',
    cue: 'A rectangle could represent more than one object.',
    success: 'Exactly. A simple rectangle with a label is enough to show the lid.',
    tryAgain: 'A neat rectangle is not enough if nobody knows what it represents.',
    options: [
      { id: 'rectangle', name: 'Rectangles only', svg: lids() },
      { id: 'label', name: 'Rectangles with “lid”', svg: lids(true), correct: true },
      { id: 'decorated', name: 'Detailed rectangles only', svg: lids(false, true) },
    ],
  },
];
