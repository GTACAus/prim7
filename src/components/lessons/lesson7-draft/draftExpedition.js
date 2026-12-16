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
        label: "Explore the deep ocean",
        type: "read",
        autoComplete: true,
        prompt: "Meet the explorers. Press <strong>NEXT</strong> when you're ready to dive.",
      },
      {
        id: "m1-failure",
        label: "Camera trouble",
        type: "reflection",
        selectionKey: "cameraInspection",
        prompt: "Look at the camera and its live feed. What needs fixing? Write one observation, then press CHECK.",
        tryAgainMessage: "Write one thing you noticed about the camera first.",
        successTitle: "Camera needs maintenance",
        successMessage: "The metal looks rusty, and the live picture is failing. We'll bring the camera back and investigate how to stop this happening again.",
      },
    ],
  },
  {
    id: "mission-2",
    title: "Rust Investigation",
    nav: { number: "02", title: "Mission 2", subtitle: "Rust Investigation" },
    stages: [
      {
        id: "m2-rust-experiment",
        label: "Test what affects rust",
        type: "read",
        autoComplete: true,
        prompt: "Our fair-test question: How does the liquid affect how much steel wool rusts? Look at the three jars, then explore how scientists record experiments.",
      },
      {
        id: "m2-explore-scientific-drawings",
        label: "Explore scientific drawings",
        type: "observation",
        selectionKey: "drawingNoticing",
        prompt: "Use the fair-test drawing checklist. Does the ramp experiment diagram follow the rules? Write one thing you notice.",
        tryAgainMessage: "Write one thing you notice about the ramp diagram first.",
        successTitle: "Observation recorded",
        successMessage: "Check for simple shapes and labels that show what changes and what is measured. Now use those ideas to draw our jar setup.",
      },
      {
        id: "m2-diagram-decisions",
        label: "Draw the fair-test setup",
        type: "item-match",
        prompt: "Use the jar photo and checklist. Choose the clearest symbols to build a diagram we could use to repeat the fair test.",
        successTitle: "Diagram recorded",
        successMessage: "Your labelled diagram helps us remember the materials and arrangement for this test.",
      },
      {
        id: "m2-rust-results",
        label: "Reasoned prediction and results",
        type: "rust-results",
        prompt: "Make a reasoned prediction, reveal the 24-hour results, then decide which liquid protected the steel wool best.",
        tryAgainMessage: "Choose a prediction, give a reason, reveal the results and choose which liquid protected the metal best.",
        successTitle: "Results explained",
        successMessage: "Saltwater caused the most rust, and oil the least. Oil slowed rusting by helping keep water and oxygen away from the steel wool.",
      },
      {
        id: "m2-camera-fixed",
        label: "Test the new camera",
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
        prompt: "Compare the live video with the fish diagrams. Which fish is in the water?",
        successMessage: "You identified the fish!",

        tryAgainMessage: "Compare its body, fins and markings. Try again.",
      },
      {
        id: "m4-clownfish",
        label: "Choose a scientific drawing",
        type: "multiple-choice",
        selectionKey: "clownfishDiagram",
        answer: "scientific",
        prompt: "Which drawing best shows the clownfish's features?",
        successMessage: "Simple outlines and labels make the fish's features easy to see.",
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
      drawingNoticing: "",
      diagramBonus: "",
      rustPrediction: "",
      rustReason: "",
      rustResultsRevealed: false,
      rustConclusion: "",
      rustProtectionChoice: "",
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
export const FAIR_TEST_DRAWING_CHECKLIST = [
  "Use simple lines, without shading",
  "Label materials and equipment",
  "Show what is changed in the test",
  "Show what is measured or observed",
];

export const ANIMAL_DRAWING_CHECKLIST = [
  "Draw the body's outline without shading",
  "Show important body features",
  "Label the features you can see",
  "Draw what you observe, not what you imagine",
];

/* The frogfish leader lines students label in their own words. "given"
   is filled in for them (they have not met a lure before); "example" is
   the label shown in the comparison example afterwards. */
export const FROGFISH_LABELS = [
  {
    key: "caudal-fin",
    example: "Tail fin",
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
const woolSample = (labelled = false, neat = false) => svg(`
  <path d="M34 18V108H139V18" fill="none" stroke="#24475b" stroke-width="3"/>
  <path d="M37 64H136" fill="none" stroke="#3c9cc1" stroke-width="2.5"/>
  ${neat
    ? '<ellipse cx="86" cy="90" rx="34" ry="13" fill="none" stroke="#35434c" stroke-width="2.5"/>'
    : '<path d="M51 88q16 -35 26 0q9 -29 23 0q11 -24 18 6q-6 15 -26 7q-34 16 -41 -13" fill="none" stroke="#35434c" stroke-width="3"/>'}
  ${labelled ? '<path d="M111 89L163 44H254" stroke="#1a3d51" stroke-width="2" fill="none"/><text x="171" y="37" font-size="16" font-weight="800" fill="#1a3d51">Steel wool</text>' : ''}
`);
const lidSample = (kind = 'simple') => svg(`
  <path d="M50 50V107H158V50" fill="none" stroke="#24475b" stroke-width="3"/>
  ${kind === '3d'
    ? '<path d="M44 46L55 37H170V44L158 52H44Z" fill="#d8e4ea" stroke="#24475b" stroke-width="2"/><path d="M50 42L163 42" stroke="#627e91" stroke-width="2"/>'
    : kind === 'shaded'
      ? '<rect x="43" y="40" width="122" height="10" fill="#597588" stroke="#24475b" stroke-width="2"/><path d="M46 42L157 48M50 41L161 47" stroke="#cedde5" stroke-width="2"/>'
      : '<rect x="43" y="40" width="122" height="9" fill="none" stroke="#24475b" stroke-width="3"/>'}
  <path d="M157 44L188 16H256" stroke="#1a3d51" stroke-width="2" fill="none"/>
  <text x="204" y="13" fill="#1a3d51" font-size="16" font-weight="800">Lid</text>
`);
const topDownJars = svg([46,135,224].map(x => `<circle cx="${x}" cy="66" r="31" stroke="#24475b" stroke-width="3" fill="none"/><circle cx="${x}" cy="66" r="23" stroke="#7aaaba" stroke-width="2" fill="none"/>`).join(''));

const detailedJars = svg(`<defs><linearGradient id="detailed-glass" x1="0" x2="1"><stop stop-color="#cfe6f5"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#b5d4e7"/></linearGradient></defs>` +
  [14,104,194].map(x => `<g><rect x="${x+4}" y="26" width="54" height="74" rx="9" fill="url(#detailed-glass)" stroke="#759bad" stroke-width="2"/><rect x="${x+2}" y="17" width="58" height="11" rx="2" fill="#9aabb8" stroke="#506e7f"/><path d="M${x+13} 34V91" stroke="white" stroke-width="5" opacity=".8"/><path d="M${x+10} 60H${x+53}" stroke="#6fa5c0" stroke-width="2"/><ellipse cx="${x+31}" cy="84" rx="19" ry="10" fill="#6d7b82" opacity=".8"/></g>`).join(''));

export const DIAGRAM_DECISIONS = [
  {
    id: 'jars',
    question: 'What is the clearest way to draw our three jars?',
    cue: 'Different viewpoints can show different details. Which drawing shows the jars and their contents most clearly?',
    success: 'Simple side-view outlines show the jars clearly. They are quick to draw and easy to understand.',
    tryAgain: 'Choose a clear shape that anyone could draw and recognise.',
    options: [
      { id: 'detailed', name: 'Realistic jars', svg: detailedJars, feedback: 'This shows the jars, but we do not need artistic detail or special materials. Simple lines are easier for everyone to draw.' },
      { id: 'simple', name: 'Three simple outlines', svg: trio(), correct: true },
      { id: 'top-down', name: 'Top-down view', svg: topDownJars, feedback: 'Looking down from above can show the jar positions. But the side view better shows the liquid level and what is inside each jar.' },
    ],
  },
  {
    id: 'liquids',
    question: 'How can we tell which liquid is in each jar?',
    cue: 'A line shows the liquid level. But what liquid is it?',
    success: 'A line shows the liquid level. Labels tell us which liquid is in each jar.',
    tryAgain: 'A line or a colour could stand for many liquids. Names make it clear.',
    options: [
      { id: 'line', name: 'Lines only', svg: blanks, feedback: 'The lines show the liquid level, but not which liquid is which.' },
      { id: 'names', name: 'Lines and labels', svg: namedLiquids, correct: true },
      { id: 'colour', name: 'Colours only', svg: trio([{ color:'#aedaf7'}, { color:'#d0defb'}, { color:'#f4d27c'}]), feedback: 'Colour is not enough. A blue shape could stand for different liquids, and not everyone uses colour.' },
    ],
  },
  {
    id: 'steel-wool',
    question: 'How can we show this drawing means steel wool?',
    cue: 'The shapes do not have to match exactly. Look at the labels.',
    success: 'Exactly. Different simple squiggles can work. The label tells us what they represent.',
    tryAgain: 'Neatness is not what matters here. The reader needs to identify the material.',
    options: [
      { id: 'rough', name: 'Drawing only', svg: woolSample(false), feedback: 'It is a useful drawing, but we still need a label to identify the material.' },
      { id: 'label', name: 'Drawing with label', svg: woolSample(true), correct: true },
    ],
  },
  {
    id: 'lids',
    question: 'Which labelled lid is clearest to draw?',
    cue: 'All three say “Lid”. Which one is simple and easy to copy?',
    success: 'A simple labelled rectangle is enough. Extra shading or 3D detail does not make the setup easier to understand.',
    tryAgain: 'Choose the version that is easiest to draw clearly.',
    options: [
      { id: '3d', name: '3D lid with label', svg: lidSample('3d'), feedback: 'This is labelled, but 3D detail is not needed to explain our fair-test setup.' },
      { id: 'label', name: 'Simple lid with label', svg: lidSample('simple'), correct: true },
      { id: 'shaded', name: 'Shaded lid with label', svg: lidSample('shaded'), feedback: 'The label helps, but shading adds work without making the lid clearer.' },
    ],
  },
];
