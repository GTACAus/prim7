/*
  Lesson 7 (Expedition Log): the missions and their stages, the animals of
  the final mission and the field guide, and the scientific-symbol rounds
  of Mission 2. <Expedition> plays through missionConfig one stage at a
  time.

  Stage types (what CHECK validates):
    read             nothing to do; CHECK reveals successMessage (if any).
                     autoComplete: true marks it done as soon as it opens
    damage-check     exactly the right camera damage picked (Mission 2)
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
        label: "What is deep sea exploration?",
        type: "read",
        autoComplete: true,
        prompt:
          "Read the expedition briefing. You will explore how scientists record what they see, even when a camera fails. Then press <strong>NEXT</strong>.",
      },
      {
        id: "m1-failure",
        label: "What can go wrong?",
        type: "short-answer",
        selectionKey: "backupAnswer",
        prompt: "Write down your answer, then press <strong>CHECK</strong>.",
        tryAgainMessage: "Type your answer in the box before you press CHECK.",
        successTitle: "Answer",
        successMessage:
          "If camera footage is lost, scientists can still communicate their observations using notes and scientific drawings. To change your answer, press RESET.",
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
        label: "Inspect the camera",
        type: "damage-check",
        selectionKey: "cameraDamage",
        prompt:
          "Look closely at the camera in the ROV footage. Select every type of damage you can see, then press <strong>CHECK</strong>.",
        successTitle: "Answer",
        successMessage:
          "The camera lens is cracked, and its metal casing is rusty. " +
          "Rust can form on iron or steel exposed to water and oxygen, weakening the metal.",
      },
      {
        id: "m2-rust-experiment",
        label: "Rust Experiment",
        type: "read",
        autoComplete: true,
        prompt:
          "The team will investigate how liquids affect steel in a fair test. Look at the three jars, then press <strong>NEXT</strong> to represent the set-up with scientific symbols.",
      },
      {
        id: "m2-symbol-match",
        label: "Draw the experiment using scientific symbols",
        type: "item-match",
        successMessage: "You represented the equipment with simple symbols. Next, add labels so another scientist knows what each part means.",
        prompt:
          "Match each of the four parts of the fair-test set-up to its scientific symbol. Then press <strong>CHECK</strong>.",
      },
      {
        id: "m2-drag-and-drop",
        label: "Label the scientific diagram",
        type: "dragdrop",
        selectionKey: "diagramLabels",
        successMessage: "Now the parts of the experiment are clear to anyone reading your diagram. Press NEXT to draw your own.",
        prompt: "Labels help other scientists understand your diagram. Place all three labels, then press <strong>CHECK</strong>.",
      },
      {
        id: "m2-draw-rust-experiment",
        label: "Draw the rust experiment",
        type: "read",
        successMessage: "Your diagram records the fair-test set-up. Next, compare examples to see what makes a scientific diagram easy to read.",
        prompt:
          "Draw the fair-test set-up on your worksheet using clear lines and labels. When you finish, press <strong>CHECK</strong>.",
      },
      {
        id: "m2-choose-scientific-drawing",
        label: "Which is the correct scientific diagram?",
        type: "multiple-choice",
        successMessage: "You have chosen a clear way to communicate the experiment. Next, examine the fair-test results and draw a conclusion.",
        selectionKey: "rustScientificDrawing",
        answer: "option-2",
        prompt: "Which scientific diagram shows the set-up most clearly? Compare the choices with the checklist, then press <strong>CHECK</strong>.",
        tryAgainMessage:
          "Look again at the Checklist. A scientific drawing uses clear, simple lines, the main parts only, clear labels and no extra colour or decoration.",
      },
      {
        id: "m2-rust-results",
        label: "The results are in",
        type: "short-answer",
        selectionKey: "rustConclusion",
        prompt: "Compare the results after 24 hours. Write your conclusion, then press <strong>CHECK</strong>.",
        tryAgainMessage: "Type your answer in the box before you press CHECK.",
        successTitle: "Conclusion",
        successMessage:
          "In this test, the steel wool in saltwater showed the most rust. " +
          "The steel wool in oil showed the least rust. To change your answer, press RESET.",
      },
      {
        id: "m2-camera-fixed",
        label: "Mission 2 Complete",
        type: "button-reveal",
        prompt:
          "Before exploring the deep sea, test the repaired camera in shallow water. Press GO TO SHALLOW WATERS and watch the transition. NEXT unlocks when the camera is ready.",
      },
    ],
  },
  {
    id: "mission-4",
    title: "Shallow-Water Camera Trials",
    nav: {
      number: "03",
      title: "Mission 3",
      subtitle: "Shallow-Water Camera Trials",
    },
    stages: [
      {
        id: "m4-identify",
        label: "Camera's back on! Time to test",
        type: "multiple-choice",
        selectionKey: "shallowFish1",
        answer: "rudd",
        successMessage: "You matched the fish using its visible features. Next, explore how a scientific drawing can communicate those features.",
        prompt:
          "Compare the fish in the video with the reference pictures. Which one has matching features? Choose it, then press <strong>CHECK</strong>.",
        tryAgainMessage:
          "Look again at the main features: body shape, fin shape and position, mouth shape and markings.",
      },
      {
        id: "m4-clownfish",
        label: "Which clownfish is drawn like a scientist?",
        type: "multiple-choice",
        selectionKey: "clownfishDiagram",
        answer: "scientific",
        successMessage: "Clear outlines and important features make scientific drawings easier to understand. Next, practise adding labels.",
        prompt:
          "Choose the drawing that would help another scientist recognise the clownfish. Then press <strong>CHECK</strong>.",
        tryAgainMessage:
          "A good scientific drawing has clear, simple lines. It shows the important parts you can see. It has no colour, no shading and no extra detail.",
      },
      {
        id: "m4-batfish-labels",
        label: "Label the red-lipped batfish",
        type: "dragdrop",
        selectionKey: "batfishLabels",
        successMessage: "The labels explain the batfish’s features. Next, try labelling another unusual fish without a word bank.",
        prompt:
          "Labels tell other scientists which part is which. Drag all five labels to their matching lines, then press <strong>CHECK</strong>.",
        tryAgainMessage:
          "Follow each label line back to the part it points to, then put all five labels in the right boxes.",
      },
      {
        id: "m4-frogfish-labels",
        label: "Your turn: label the frogfish",
        type: "text-response",
        successMessage: "You practised making scientific drawings useful to other people. Press NEXT to explore animals in deeper water.",
        prompt:
          "Use what you practised: write a label for each feature, without a word bank. Press <strong>CHECK</strong> to compare your labels with an example.",
      },
    ],
  },
  {
    id: "mission-5",
    title: "Unknown Species",
    nav: {
      number: "04",
      title: "Mission 4",
      subtitle: "Unknown Species Detected",
    },
    stages: [
      { id: "m5-finale", label: "Unknown Species Detected", type: "finale" },
      {
        id: "m5-identify",
        label: "Which animal did you see?",
        type: "multiple-choice",
        selectionKey: "species",
        successMessage: "Your drawing helped another explorer identify the animal. Now explore the field guide to learn about more creatures scientists have recorded.",
        prompt:
          "Show your scientific drawing to a partner. Ask them to choose the matching animal, then press <strong>CHECK</strong>.",
        tryAgainMessage:
          "That is not the animal in the drawing. Look at its shape again and try another option.",
      },
      {
        id: "m5-field-guide",
        label: "Deep-Sea Field Guide",
        type: "read",
        prompt:
          "You identified one animal. Other explorers have recorded many more! Open the species files to discover which features help these animals survive in their habitats.",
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
      rustSymbolMatchTest: { index: 0 },
      cameraDamage: [],
      rustScientificDrawing: "",
      rustConclusion: "",
      backupAnswer: "",
      diagramLabels: {},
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
  "Use clear, simple lines",
  "Draw main features only",
  "Limited or no shading",
  "Include clear labels",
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
   MISSION 2: SCIENTIFIC SYMBOLS
   One round per part of the experiment, always in this order. Each round
   offers its own options; the correct one adds its piece to the diagram,
   so the three jars are drawn first, then liquid, steel wool and lids.
   ================================================== */

const DRAW = asset("images/lesson7/mission2/draw_diagram/");

/* The three liquids compared; each gets its own jar in the diagram. */
const RUST_LIQUID_TYPES = ["Water", "Oil", "Sea water"];

/* Shared geometry for the three-jar group: every round draws into the
   same jars, so all pieces use the same numbers and position. */
const JAR_DX = 150; // horizontal spacing between the jars
const JAR_LEFT = -90;
const JAR_WIDTH = 100;
const JAR_TOP = 22;
const JAR_BOTTOM = 130;
const JAR_TYPE_LABEL_Y = JAR_BOTTOM + 16;
const JAR_VOLUME_LABEL_Y = JAR_BOTTOM + 30;
const JAR_LIQUID_HEIGHT = 60;

/* Where the jar group sits in the diagram's viewBox. */
const JAR_GROUP_POSITION = { x: 12, y: 35 };

/* A small scribble (centred on 0,0) for each jar's steel wool. */
const STEEL_WOOL_ICON_PATH =
  "M-10,4 Q-6,-6 0,2 Q4,-8 10,2 Q14,-6 18,4 Q20,10 12,10 " +
  "Q16,16 8,14 Q10,20 2,16 Q-4,20 -8,14 Q-14,16 -12,10 Q-18,8 -10,4 Z";
const STEEL_WOOL_HEIGHT = 32;
const STEEL_WOOL_SCALE = 1.7;

/* the same piece once per jar, each shifted along by JAR_DX */
function inEachJar(buildPiece) {
  return RUST_LIQUID_TYPES.map(
    (liquidType, index) =>
      `<g transform="translate(${index * JAR_DX},0)">${buildPiece(liquidType)}</g>`,
  ).join("");
}

const emptyJars = inEachJar(
  () =>
    `<path d="M${JAR_LEFT} ${JAR_TOP} V${JAR_BOTTOM} H${JAR_LEFT + JAR_WIDTH} V${JAR_TOP}" fill="none" stroke="currentColor" stroke-width="3"/>`,
);

const liquidFill = (volumeLabel) =>
  inEachJar(
    (liquidType) =>
      `<line x1="${JAR_LEFT}" y1="${JAR_BOTTOM - JAR_LIQUID_HEIGHT}" x2="${JAR_WIDTH + JAR_LEFT}" y2="${JAR_BOTTOM - JAR_LIQUID_HEIGHT}" fill="none" stroke="currentColor" stroke-width="3" />` +
      `<text x="${JAR_LEFT + JAR_WIDTH / 2}" y="${JAR_TYPE_LABEL_Y}" text-anchor="middle">${liquidType}</text>` +
      `<text x="${JAR_LEFT + JAR_WIDTH / 2}" y="${JAR_VOLUME_LABEL_Y}" text-anchor="middle">${volumeLabel}</text>`,
  );

const steelWool = inEachJar(
  () =>
    `<path d="${STEEL_WOOL_ICON_PATH}" transform="translate(${JAR_LEFT + JAR_WIDTH / 2}, ${JAR_BOTTOM - STEEL_WOOL_HEIGHT}) scale(${STEEL_WOOL_SCALE})" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
);

const jarLids = inEachJar(
  () =>
    `<rect x="${JAR_LEFT - 3}" y="${JAR_TOP - 14}" width="${JAR_WIDTH + 6}" height="10" fill="none" stroke="currentColor" stroke-width="3"/>`,
);

const img = (file, alt) => `<img src="${DRAW}${file}" alt="${alt}">`;

/* html is what the option button shows; diagramHtml (on the correct option)
   is what it adds to the diagram, at JAR_GROUP_POSITION. */
export const RUST_SYMBOL_ROUNDS = [
  {
    id: "jar",
    label: "Jar",
    promptHtml: img("jar.png", "Jar in the rust experiment"),
    options: [
      {
        id: "jar",
        label: "Jar symbol",
        correct: true,
        html: '<svg width="72" height="72" viewBox="0 0 60 60" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 10 V50 H50 V10" fill="none" stroke="currentColor" stroke-width="4"/></svg>',
        diagramHtml: emptyJars,
      },
      {
        id: "jar-image",
        label: "Jar Image",
        html: img("jar.png", "Image of a jar"),
      },
      {
        id: "jar-drawing",
        label: "Jar Drawing",
        html: img("jar-drawing.png", "Drawing of a jar"),
      },
    ],
  },
  {
    id: "liquid",
    label: "Liquid",
    promptHtml: img("liquid.png", "Liquid inside the jar"),
    // answered with a volume, not a symbol
    options: [
      { id: "liquid-50ml", label: "50 ml", html: "50 ml" },
      {
        id: "liquid-150ml",
        label: "150 ml",
        html: "150 ml",
        correct: true,
        diagramHtml: liquidFill("150 ml"),
      },
      { id: "liquid-500ml", label: "500 ml", html: "500 ml" },
    ],
  },
  {
    id: "steel-wool",
    label: "Steel wool",
    promptHtml: img("steel-wool.png", "Steel wool inside the jar"),
    options: [
      {
        id: "steel-wool",
        label: "Steel wool symbol",
        correct: true,
        html:
          '<svg width="72" height="72" viewBox="10 20 80 80" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M20 50 Q30 30 42 48 Q50 30 60 48 Q70 28 82 48 Q88 60 76 62 Q84 74 68 72 Q72 84 56 78 Q48 90 36 78 Q22 84 24 68 Q12 64 20 50 Z"></path>' +
          "</svg>",
        diagramHtml: steelWool,
      },
      {
        id: "steel-wool-image",
        label: "Steel Wool Image",
        html: img("steel-wool.png", "Image of Steel Wool"),
      },
      {
        id: "steel-wool-drawing",
        label: "Steel Wool Drawing",
        html: img("steel-wool-drawing.png", "Drawing of steel wool"),
      },
    ],
  },
  {
    id: "jar-lid",
    label: "Jar lid",
    promptHtml: img("jar-lid.png", "Jar lid on the rust experiment"),
    options: [
      {
        id: "jar-lid",
        label: "Jar lid symbol",
        correct: true,
        html: '<svg width="72" height="72" viewBox="0 0 60 60" aria-hidden="true"><rect x="8" y="24" width="44" height="10" fill="none" stroke="currentColor" stroke-width="4"/></svg>',
        diagramHtml: jarLids,
      },
      {
        id: "jar-lid-image",
        label: "Jar Lid Image",
        html: img("jar-lid.png", "Image of a jar lid"),
      },
      {
        id: "jar-lid-drawing",
        label: "Jar Lid Drawing",
        html: img("jar-lid-drawing.png", "Drawing of a jar lid"),
      },
    ],
  },
].map((round) => {
  const correct = round.options.find((o) => o.correct);
  return {
    ...round,
    diagramHtml: correct.diagramHtml ?? correct.html,
    diagramTransform: `translate(${JAR_GROUP_POSITION.x},${JAR_GROUP_POSITION.y})`,
  };
});
