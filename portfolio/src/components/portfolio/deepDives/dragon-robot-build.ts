import type { Media, Stage } from "./types";

const D = "/media/dragon/deep/";

const A = "/media/dragon/assembly/";

/** Hero and homepage card: the finished robot with its remote, beside the side view with the hatch open. */
export const DRAGON_HERO = `${A}hero.webp`;

/**
 * Photos of the finished robot, from Louis (Dec. 2026); the bubble tank is cropped from a photo in the spec booklet.
 * They show in the timeline's last stage.
 */
export const assemblyPhotos: Media[] = [
  { src: `${A}robot-controller.webp`, caption: "The finished robot and its remote: five 60 mm arcade buttons on a printed case", kind: "photo", shape: "tall" },
  { src: `${A}side.webp`, caption: "Top hatch open: the electronics bay, a wing on its hinge and the head that holds the bubble module", kind: "photo", shape: "square" },
  { src: `${A}wing-servo.webp`, caption: "A wing on its hinge, pushed by an MG90S servo", kind: "photo", shape: "tall" },
  { src: `${A}internals.webp`, caption: "Inside the body: the egg tube, both LiPo cells and the wiring", kind: "photo", shape: "tall" },
  { src: `${A}egg-tube.webp`, caption: "The egg tube from above, with the Pringles-lid trapdoor and its servo", kind: "photo", shape: "tall" },
  { src: `${A}underside.webp`, caption: "Underside: the rear TT gear motors and the egg tube's exit", kind: "photo", shape: "tall" },
  { src: `${A}bubble-tank.webp`, caption: "Bubble tank: a clear bottle with a flip cap and a 125 mL fill line", kind: "photo", shape: "tall" },
  { src: `${A}battery.webp`, caption: "One of the two 3.7 V 2000 mAh cells, unplugged for charging", kind: "photo", shape: "tall" },
];

/** Build photos from Louis: the remote and the electronics before they went into the case and the body. */
const buildPhotos: Media[] = [
  { src: `${A}remote-board.webp`, caption: "The course remote board, tested with a jumper wire before the arcade buttons arrived", kind: "photo", shape: "tall" },
  { src: `${A}controller-solder.webp`, caption: "Soldering the button leads inside the remote case, which runs on 4 AA cells", kind: "photo", shape: "tall" },
  { src: `${A}controller-buttons.webp`, caption: "The five arcade buttons wired to the board", kind: "photo", shape: "tall" },
  { src: `${A}lipo-charger.webp`, caption: "Charging one cell on a 1S USB charger: the cells have no balance lead", kind: "photo", shape: "tall" },
  { src: `${A}bench-wiring.webp`, caption: "Bench wiring of the drivers and the ESP32 beside the body", kind: "photo", shape: "tall" },
];

/** RP3 detail design to final assembly (Oct. 26 to Dec. 2026). */
export const buildStages: Stage[] = [
  {
    date: "Oct. 26 to Nov. 18, 2026",
    phase: "Detail design",
    title: "An MDF plate replaced by a laser-cut plywood box",
    summary:
      "The first chassis was a HB43 MDF board from Home Depot. With only the 4 motors on it, it already weighed 600 g, 40% of the 1.5 kg limit. The team redrew the structure as a six-face box in 1/4 in plywood, laser-cut with lightening cut-outs, and joined it with steel brackets and M3 screws.",
    points: [
      "The concept changed on the way: 4 driven wheels on 2 DRV8833 boards, one MG90S servo per wing on a hinge, and one printed bubble module with a single motor in place of a fan, a pump and a servo.",
      "The bubble module copies a commercial bubble gun. Its gears squeeze a silicone tube to lift soap from the 125 mL tank to the mouth.",
      "The egg sits in a recycled cardboard tube. A Pringles lid on a servo horn is the trapdoor.",
      "Three parts are made in the shop to meet the rule: wing 040 by laser, end panel 004 by saw, base plate 002 drilled with a hole saw.",
      "Wings open, the robot measures 450 × 433 × 309 mm.",
    ],
    calcs: [
      {
        title: "Mass freed by the plywood box",
        given: ["MDF board + 4 motors = 600 g", "TT motor = 33 g", "New plywood base plate (002) = 168 g", "Limit = 1,500 g"],
        steps: [
          "MDF board alone = 600 − 4 × 33 = 468 g, 31% of the limit",
          "Saving = 468 − 168 = 300 g, a 64% cut on that part",
          "Share of the limit = 300 / 1,500 = 20%",
          "Whole structure (6 faces, screws, hinges, wings) = 550 g, only 82 g more than the old board alone",
        ],
        result: "300 g freed, 20% of the mass limit, for the mechanisms, the batteries and the charger. An earlier draft said 115 g and 75%, and the assembled RP3 file and the spec booklet still print it; the corrected section and the BOM give 168 g and 64%.",
        source: "RP3 report, part 2.2",
        proof: { src: `${D}proof-mass.webp`, caption: "RP3 part 2.2: the MDF board, the plywood box and the 300 g saving", kind: "document" },
      },
    ],
    media: [
      { src: "/media/dragon/final-render.webp", caption: "Final assembly in SOLIDWORKS: plywood box, wings, head with the bubble module and tail", kind: "render", shape: "tall" },
      { src: `${D}plywood-box.webp`, caption: "The plywood box in CATIA: six faces with cut-outs, and the two wings", kind: "render", shape: "wide" },
      { src: `${D}laser-layout.webp`, caption: "Laser-cut layout: the 7 plywood parts nested on one sheet", kind: "drawing", shape: "wide" },
      { src: `${D}drawing-a-assembly.webp`, caption: "Drawing A, sheet 1: general assembly, 450 × 433 × 309 mm", kind: "drawing", shape: "wide" },
      { src: `${D}drawing-a-exploded.webp`, caption: "Drawing A, sheet 2: exploded view, parts list and assembly order", kind: "drawing", shape: "wide" },
      { src: `${D}drawing-b-body.webp`, caption: "Drawing B: the body, 280 × 180 × 150 mm", kind: "drawing", shape: "wide" },
      { src: `${D}drawing-c-wheel.webp`, caption: "Drawing C: wheel module, TT motor on a bracket with a 69 mm wheel", kind: "drawing", shape: "wide" },
      { src: `${D}drawing-040-wing.webp`, caption: "Detail 040: laser-cut wing, 170 × 113.5 mm", kind: "drawing", shape: "wide" },
      { src: `${D}drawing-004-panel.webp`, caption: "Detail 004: end panel, cut by saw to 167.5 ± 0.3 mm", kind: "drawing", shape: "wide" },
    ],
  },
  {
    date: "Nov. 2026",
    phase: "Checks",
    title: "Two hand calculations on the parts most likely to fail",
    summary:
      "Two checks went into the RP3 report: the egg servo's horn in bending, and the gap between each wheel and its cut-out in the base plate. Both were recomputed here and match.",
    calcs: [
      {
        title: "Egg servo horn: load at first yield",
        given: [
          "Span L = 19.5 mm, width b = 5.1 mm, thickness e = 2 mm, Ø1 mm hole at mid-span",
          "Assumed POM-C: E = 2,800 MPa, Re = 67 MPa",
          "Model: simply supported, central load F",
        ],
        steps: [
          "M max = F·L / 4 = 4.875·F N·mm",
          "Net width at the hole = 5.1 − 1 = 4.1 mm",
          "I net = 4.1 × 2³ / 12 = 2.733 mm⁴, c = 1 mm",
          "F lim = 4·Re·I / (L·c) = 4 × 67 × 2.733 / 19.5 = 37.56 N",
          "Deflection at F lim, with the hole: 0.626 mm",
        ],
        result: "The horn starts to yield at 37.6 N, with 0.626 mm of deflection. The report does not compute the load the trapdoor applies, so there is no safety factor yet.",
        source: "RP3 report, part 3.1",
        proof: { src: `${D}proof-horn.webp`, caption: "RP3 part 3.1: deflection through the hole and the conclusion, 37.561 N and 0.626 mm", kind: "document" },
      },
      {
        title: "Wheel to base plate clearance, worst case",
        given: [
          "A1 = 140 ± 0.2 mm (centre to plate end), A2 = 20 ± 0.2, A3 = 80 ± 0.2 (laser cut)",
          "A4 = 80 ± 0.4 mm (axle position: hole ± 0.2, M3 screw in a Ø3.4 mm hole ± 0.2)",
          "R = 35 ± 0.15 mm (4 wheels measured)",
        ],
        steps: [
          "JA = A4 − R − (A1 − A2 − A3), nominal 5 mm",
          "JA min = 79.6 − 35.15 − (140.2 − 19.8 − 79.8) = 3.85 mm",
          "JB = (A1 − A2) − A4 − R, nominal 5 mm",
          "JB min = (139.8 − 20.2) − 80.4 − 35.15 = 4.05 mm",
          "Check: JA range 6.15 − 3.85 = 2.3 = 2 × (0.2 + 0.2 + 0.2 + 0.4 + 0.15)",
        ],
        result: "Both gaps stay above 3.8 mm, so the wheels never touch the plate. The first pass assumed 4.5 mm screw holes and gave 3.3 mm; cutting the holes to Ø3.4 on drawing 002 raised the minimum to 3.85 mm.",
        source: "RP3 report, part 3.2; detail drawing 002",
        proof: { src: `${D}proof-stack.webp`, caption: "RP3 part 3.2: dimension chain and worst-case table", kind: "document" },
      },
    ],
    media: [
      { src: `${D}drawing-002-base.webp`, caption: "Detail 002: base plate, 4 wheel cut-outs of 80 mm, Ø61 egg hole and 14 × Ø3.40 holes", kind: "drawing", shape: "wide" },
      { src: `${D}egg-trapdoor.webp`, caption: "Underside: the egg trapdoor open below the tube", kind: "render", shape: "wide" },
    ],
  },
  {
    date: "Nov. 10 to 13, 2026",
    phase: "Design review and tests",
    title: "A design review, then three wing tests",
    summary:
      "Design review 1 on Nov. 11 checked each main function of the spec on the first prototype. It already ran the course in about 45 s, but 5 functions failed. Test T-1 then tuned the wings: each run changed one thing and was scored with the competition's wing term.",
    tables: [
      {
        caption: "Design review 1, Nov. 11 (updated Nov. 17): the functions that failed and the action taken",
        head: ["Function", "Problem at the review", "Action"],
        rows: [
          ["FP-1.0 Drive on the track", "Wheels not held firmly; they veered off at start", "Wheels fixed with Velcro and zip ties"],
          ["FP-1.2, 1.4 Rotate, face the child", "No spin in place yet", "Code runs one side forward and the other in reverse"],
          ["FP-2.0 Bubbles from the mouth", "Bubble system not yet wired", "Pump and fan wired first; replaced later by the one-motor bubble module"],
          ["FP-4.0 Egg in the target", "Drop not tested", "Test the drop on a mock target and adjust the trapdoor angle"],
          ["FP-4.1 Hold the egg", "The ball fell straight through the open tube", "A Pringles lid across the tube became the trapdoor"],
        ],
      },
    ],
    iterations: [
      { name: "Run A, Nov. 10", summary: "Wing tied to the servo horn with an elastic, no hinge.", verdict: "dropped", reason: "The elastic pressed the wing on the body. The servo stalled: 0 cycles." },
      { name: "Run B, Nov. 11", summary: "Elastic removed, metal hinges added. Servo far from the wing.", verdict: "revised", reason: "The horn barely reached the wing: 1 cycle. The servo holes were already laser-cut, so the wing had to move instead." },
      { name: "Run C, Nov. 13", summary: "Wing moved closer to the servo on its hinge.", verdict: "kept", reason: "Opens well past 45°. 3 full symmetric cycles, wing score 100." },
    ],
    media: [{ src: `${D}wing-test-log.webp`, caption: "Test log T-1: setup, observation, score and conclusion for runs A, B and C", kind: "document", shape: "wide" }],
  },
  {
    date: "Nov. 13 to 25, 2026",
    phase: "Firmware",
    title: "One ESP32 loop runs the drive and three mechanisms",
    summary:
      "Louis wrote the robot's firmware in C++ on PlatformIO, in 7 commits from Nov. 13 to Dec. 3. Nothing in the loop blocks: servos step toward a target every 5 ms, so the robot can drive while the wings flap.",
    points: [
      "Drive: forward and back run both sides; one turn button spins the robot in place. A single turn press waits 80 ms so a two-button press never starts with a twitch.",
      "The action button counts taps within 500 ms: 1 tap toggles the egg, 2 flap the wings, 3 run the bubbles.",
      "A bubble dose ran 1.5 s in November. On Dec. 3 it became 4 s, then 10 s per press, with a 1 s cooldown; the phone page runs the pump while its button is held.",
      "29 settings can be changed live from a phone on the bench and saved to flash. At competition only the course remote is used.",
      "GPIO 34 and 35 have no internal pull-up and rely on the dongle's. GPIO 12 is avoided because it is a boot strapping pin.",
      "The remote board comes from the course, already programmed. Only the robot's ESP32 runs the team's code.",
    ],
    calcs: [
      {
        title: "Wing sequence timing in the code",
        given: ["Left wing 120° → 8° (112°), right wing 60° → 180° (120°)", "Servo speed 110 °/s", "100 ms pause at each end", "The next move waits for both servos"],
        steps: [
          "Slower wing sets the pace: 120 / 110 = 1.09 s each way",
          "One cycle = 2 × 1.09 + 2 × 0.1 = 2.38 s",
          "3 cycles = 3 × 2.18 + 5 × 0.1 = 7.05 s (no pause after the last one)",
        ],
        result: "Each cycle lasts 2.38 s, above the 1 s minimum. The two servos travel 112° and 120°, so the wing angles depend on how each horn is mounted; run C confirmed both pass 45°.",
        source: "main.cpp, updateWings() and wing constants",
      },
      {
        title: "Motor voltage cap",
        given: ["TT motors and the bubble gun motor are 6 V parts", "An XL6009 converter holds the motor rail near 9 V (9.3 V in the code's comment)", "Cap rule in the code: duty = 255 × 6 V / rail voltage"],
        steps: [
          "Wheels: 165 / 255 × 9.3 = 6.0 V",
          "Bubble motor: 65% × 9.3 = 6.0 V",
          "Straight from the cells instead, 7.4 V nominal: 165 / 255 × 7.4 = 4.8 V, falling as they drain",
        ],
        result: "A regulated 9 V rail keeps the motors at about 6 V for the whole charge, so the duty cap does not need retuning as the cells drain.",
        source: "main.cpp, MOTOR_MAX_DUTY and SOAP_POWER_PCT; spec booklet, data sheet",
      },
    ],
    iterations: [
      { name: "Timed run sketch (RP2)", summary: "Arduino sketch: wait 3 s, drive 5 s with a 500 ms ramp, 4 wheels on separate channels, 3 × AA.", verdict: "dropped", reason: "Replaced in November by the remote-driven PlatformIO firmware." },
      { name: "MOSFET bubble switch (RP3 snapshot)", summary: "Bubble motor on a logic-level N-MOSFET with a flyback diode.", verdict: "revised", reason: "No MOSFET was on hand on Nov. 17. The motor moved to a DRV8833 channel, and a reverse option was added." },
      { name: "Wing angles 90° → ±45° at 250 °/s", summary: "First values from the CAD.", verdict: "revised", reason: "Bench testing on Nov. 17 set 120° → 8° and 60° → 180° at 110 °/s." },
      { name: "Timed auto-course (Dec. 3 draft)", summary: "A side branch drove the course on timers alone: 644 mm, a 90° spin, 1,289 mm, a 90° spin, 644 mm, then the wings.", verdict: "dropped", reason: "Left on its branch. The remote firmware stayed on main." },
      { name: "4 direction buttons + 1 tap button", summary: "Commit of Nov. 18: one action button with counted taps instead of 3 mechanism buttons.", verdict: "kept", reason: "Five large buttons fit children with weak grip and stay under the 8-button limit." },
    ],
    tables: [
      {
        caption: "Pin map (main.cpp, commit 7a5e234 and later)",
        head: ["GPIO", "Use", "Hardware"],
        rows: [
          ["4, 5, 15, 34", "Left, right, forward, back", "Remote buttons through the dongle"],
          ["35", "Action (1, 2 or 3 taps)", "Remote button"],
          ["13, 14", "Wing servos", "2 × MG90S, 50 Hz"],
          ["16", "Egg servo", "MG90S, 50 Hz"],
          ["32, 33 / 25, 26", "Left wheels / right wheels", "DRV8833 #1 and #2, 20 kHz"],
          ["22, 23", "Bubble motor", "DRV8833 #3"],
        ],
      },
    ],
  },
  {
    date: "Nov. 17 to 18, 2026",
    phase: "Performance",
    title: "375 points measured, about 1,130 expected on the track",
    summary:
      "A 1 min 20 s video filmed off the track showed all four functions: driving, a whole bubble from the mouth, 3 wing cycles past 45° and the egg leaving under the tail. Louis wrote the performance section of the RP3 report and scored the run with the competition formula.",
    calcs: [
      {
        title: "Score from the filmed test",
        given: ["E = 1.5 (two LiPo cells)", "S1 = 150 (whole bubble), S2 = 100 (3 wing cycles)", "Circle stops, alignment and distance not measured off-track: 0", "Time not counted: 120 s"],
        steps: ["P = 1.5 × (150 + 0 + 100) + (120 − 120) + 0 + 0", "P = 375"],
        result: "375 points from what the video proves.",
        source: "RP3 report, part 2.3 (calculations by Louis Zhang)",
        proof: { src: `${D}proof-score.webp`, caption: "RP3 part 2.3, table 2: each term of P with the video time that proves it", kind: "document" },
      },
      {
        title: "Expected score on the track",
        given: ["S1 = 300 and S2 = 300 if the robot stops in both circles and aligns", "Filmed sequence: 68 s", "D = 178 cm, the rules' maximum", "y = 1, egg target not tested: BONUS2 = 0"],
        steps: ["P = 1.5 × (300 + 0 + 300) + (120 − 68) + 178 + 0", "P = 900 + 52 + 178 = 1,130", "With the egg in the target: + 300 = 1,430"],
        result: "About 1,130 points once the run is repeated on the track. One cell would give E = 2 and raise the same run to 1,430, but two cells in series supply the 7.4 V the drive needs.",
        source: "RP3 report, part 2.3; rules, scoring pages",
      },
    ],
    stats: [
      { value: "1,362 g", label: "robot by BOM, limit 1,500 g" },
      { value: "330.5 g", label: "remote with its LiPo, limit 500 g" },
      { value: "$311.23", label: "BOM cost, limit $400" },
      { value: "68 s", label: "filmed sequence" },
    ],
  },
  {
    date: "Nov. 2026",
    phase: "Build",
    title: "Wiring the remote and the robot",
    summary:
      "The course supplies the remote's radio board and its dongle. The team wired five arcade buttons to the board, printed a case for it and wired the robot's drivers and converters on the bench before they went into the body.",
    points: [
      "Each arcade switch uses its COM and NO contacts. Wired to NC, a button reads as always pressed.",
      "Before the buttons arrived, a jumper wire from a button pin to ground stood in for a press.",
      "The two 1S cells have no balance lead, so each one is charged alone on a 1S charger.",
      "All grounds are common, and the servos never draw from the ESP32's 3.3 V pin.",
    ],
    media: buildPhotos,
  },
  {
    date: "Dec. 3, 2026",
    phase: "Hand-over",
    title: "Assembled, weighed and documented for the care home",
    summary:
      "The team finished the robot and wrote a user spec booklet for the staff at Le Phare: what it does, a data sheet, eight setup and play steps, troubleshooting tables, spare parts with suppliers and an environmental review. Weighed with both cells, the robot is 1,498.5 g, 1.5 g under the limit.",
    points: [
      "The remote moved to a printed PETG case on 4 AA cells: 225.7 g, against 330.5 g with the LiPo in the RP3 design.",
      "Three XL6009 converters replaced the single LM2596 in the BOM: 9 V for the three DRV8833 boards, 5.5 V for the servos, 5 V for the ESP32 and the dongle.",
      "Draw is about 2 A per cell, 15 W on average, which gives about 1 h of continuous play.",
      "If the remote loses its signal, the robot stops.",
      "The booklet states what is still untested: stopping inside the circles, lining up on the target, bubbles through the targets and the egg in its target.",
      "Screws, brackets and Velcro hold it together with no glue on the major parts, so wood, plastic and electronics separate at end of life.",
      "No competition result is recorded in these files.",
    ],
    stats: [
      { value: "1,498.5 g", label: "robot with both cells, limit 1,500 g" },
      { value: "225.7 g", label: "remote with 4 AA, limit 500 g" },
      { value: "≈ 1 h", label: "continuous play per charge" },
      { value: "68 s", label: "filmed function sequence" },
    ],
    media: assemblyPhotos,
  },
];
