import type { TechDive } from "./types";
import { assemblyPhotos, buildStages } from "./dragon-robot-build";

export { assemblyPhotos };

const D = "/media/dragon/deep/";


/**
 * Dragon robot (MEC2105, Polytechnique Montréal, fall 2026), team Lola la Dragonne, 6 students.
 * Built from the RP1, RP2 and RP3 reports, the spec workbooks, the RP2 deck, the drawings, the ESP32 repo,
 * the user spec booklet of Dec. 3, 2026 and Louis's photos of the build (French, translated). Calculation pages and drawings stay in French as images.
 */
const dive: TechDive = {
  heading: "From six concepts to a tested prototype",
  intro:
    "A remote-controlled robot shaped like a dragon, built to entertain children with disabilities. The brief comes from Le Phare, a pediatric palliative care home in Montréal, and the finished robot and its remote are donated to it when the course ends. On a 122 × 183 cm track, the robot stops in circle 1 and releases at least one whole bubble from its mouth. It drives to circle 2, turns its whole body to face the child and flaps both wings 3 times. A bonus run drops a ping-pong egg in circle 3. Limits: 1.5 kg, $400 and 120 s. Six students built it from August to December 2026 and handed it over with a user spec booklet for the care home's staff.",
  architecture: {
    flow:
      "A child presses one of 5 arcade buttons on the course remote. The radio dongle on the robot pulls the matching ESP32 pin to 0 V. A 5 ms loop reads the buttons, ramps the wheel speeds and steps the servos toward their targets. Drive and one mechanism can run at the same time, because no step blocks. Two 3.7 V LiPo cells feed three XL6009 converters: 9 V for the motor drivers, 5.5 V for the servos and 5 V for the ESP32 and the dongle. If the radio link drops, every pin reads released and the wheels stop.",
    layers: [
      {
        name: "Inputs",
        blocks: [
          { name: "Course remote", role: "5 arcade buttons of 60 mm: white forward, red back, yellow left, green right, blue for the actions (1 tap egg, 2 taps wings, 3 taps bubbles).", tech: "Course handheld board, PETG case, 4 × AA, 225.7 g" },
          { name: "Phone page", role: "Bench tool for tuning angles and speeds live. Phones are banned at competition.", tech: "ESP32 Wi-Fi access point" },
        ],
      },
      {
        name: "Controller",
        blocks: [
          { name: "ESP32 DevKit", role: "One cooperative loop every 5 ms: buttons, tap counter, drive ramp, wing state machine, bubble timer, servo slew.", tech: "C++, PlatformIO, 961-line main.cpp" },
        ],
      },
      {
        name: "Drivers and power",
        blocks: [
          { name: "3 × DRV8833", role: "Board 1 drives the left wheels, board 2 the right wheels, board 3 the bubble motor.", tech: "20 kHz PWM, 8-bit" },
          { name: "Battery and converters", role: "9 V for the motor drivers, 5.5 V for the servos, 5 V for the ESP32 and the dongle.", tech: "2 × 3.7 V 2000 mAh LiPo, 3 × XL6009; about 1 h of play per charge" },
        ],
      },
      {
        name: "Actuators",
        blocks: [
          { name: "4 TT gear motors", role: "69 mm wheels. Each side turns together; opposite sides spin the robot in place.", tech: "Ramp 255 per 300 ms" },
          { name: "3 MG90S servos", role: "One per wing, one for the egg trapdoor.", tech: "50 Hz PWM, 500 to 2400 µs" },
          { name: "Bubble motor", role: "Turns the gears of a printed bubble module.", tech: "130-size DC motor, 10 s per dose" },
        ],
      },
      {
        name: "Mechanics",
        blocks: [
          { name: "Plywood box", role: "Six laser-cut 1/4 in faces with lightening cut-outs, 280 × 180 × 150 mm.", tech: "Steel brackets, M3 screws" },
          { name: "Wings", role: "Laser-cut plywood on 1 in hinges, pushed by the servo horns.", tech: "Detail drawing 040" },
          { name: "Bubble module and egg tube", role: "125 mL sealed tank feeds the mouth. A cardboard tube drops the egg under the tail.", tech: "PLA module, LDPE trapdoor" },
        ],
      },
    ],
    links: [
      { from: "Remote", to: "ESP32", label: "button held = pin at 0 V; link lost = all released = stop" },
      { from: "ESP32", to: "Wheels", label: "slow-decay PWM, duty capped by MOTOR_MAX_DUTY" },
      { from: "ESP32", to: "Wings", label: "1 action tap = egg, 2 taps = wings, 3 taps = bubbles" },
      { from: "XL6009 converters", to: "Servos and ESP32", label: "5.5 V and 5 V rails, common ground with the 9 V motor rail" },
    ],
  },
  stages: [
    {
      date: "Aug. 20 to Sept. 15, 2026",
      phase: "Requirements",
      title: "The rules turned into a spec sheet",
      summary:
        "The team read the brief and the competition rules and wrote a spec sheet: main functions, complementary functions and hard constraints, each with a target and a tolerance.",
      points: [
        "Course: 644 mm to circle 1, 1,289 mm to circle 2, 644 mm to circle 3. Total 2,578 mm and 270° of rotation.",
        "Wings: 3 symmetric cycles, each at least 45° from vertical and at least 1 s long, with the robot still.",
        "Turning: the whole robot must rotate to face the child. A turret on a fixed base is not allowed.",
        "Soap: at most 125 mL, poured with one hand, in a sealed tank that comes out without tools.",
        "Fabrication: at least 3 parts made by the team on shop tools. 3D prints do not count.",
        "Score: P = E·(S1 + BONUS1 + S2) + (120 − time) + D + y·z·BONUS2. One battery gives E = 2, two give E = 1.5.",
      ],
      stats: [
        { value: "1,500 g", label: "mass limit" },
        { value: "$400", label: "budget" },
        { value: "120 s", label: "mandatory run" },
        { value: "2.58 m", label: "route" },
      ],
      media: [
        { src: `${D}course-route.webp`, caption: "Course plan from the RP2 deck: three circles, the child at X, 2,578 mm and 270° of turns", kind: "chart", shape: "wide" },
        { src: `${D}spec-constraints.webp`, caption: "Spec sheet constraints: mass, cost and size, each with a level and a flexibility", kind: "document", shape: "wide" },
      ],
    },
    {
      date: "Sept. 2026",
      phase: "Concepts",
      title: "A morphological chart, six concepts, one Pugh matrix",
      summary:
        "Each function got hand-drawn options: 7 drives, 7 bubble makers, 8 wing mechanisms and 8 egg releases. The team combined them into 6 concepts and scored them in a Pugh matrix against concept 1.",
      points: [
        "Each criterion is rated −3 to +3 against the reference and multiplied by a weight K from 3 to 5.",
        "Louis's brainstorm concept became concept 2, the Dragon Bot: wheels, a fan, a motor and rod for the wings, and a ramp with a trapdoor.",
        "The walker lost on translation, rotation, stopping and time.",
        "A patent was studied for bubbles: US 12,172,097 B1, two curved blades that hold a soap film while a fan blows.",
      ],
      tables: [
        {
          caption: "Pugh matrix, RP1 (CdC étape 1, reference = concept 1)",
          head: ["Concept", "Drive / bubbles / wings / egg", "Weighted score", "Result"],
          rows: [
            ["5 Omnidirectional", "Ball casters / fan / motor and rod / belly trapdoor with pusher", "+12", "Kept"],
            ["2 Dragon Bot", "Wheels / fan / motor and rod / ramp trapdoor", "+11", "Kept"],
            ["4 Tracked", "Tracks / fan / gears and rod / vertical tube", "+7", "Kept"],
            ["1 Pneumatic", "Mecanum wheels / fan / piston / one-door trapdoor", "0", "Reference, dropped"],
            ["6 Mechanical", "Ball casters / windmill / gears / tilting ramp", "−11", "Dropped"],
            ["3 Walker", "Jointed legs / fan / motor and rod / two-door trapdoor", "−36", "Dropped"],
          ],
        },
      ],
      media: [
        { src: `${D}sketch-four-wheels.webp`, caption: "Drive option 1.1: four wheels", kind: "sketch", shape: "wide" },
        { src: `${D}sketch-tracks.webp`, caption: "Drive option 1.2: tracks", kind: "sketch", shape: "wide" },
        { src: `${D}sketch-legs.webp`, caption: "Drive option 1.4: legs, later dropped", kind: "sketch", shape: "wide" },
        { src: `${D}sketch-fan.webp`, caption: "Bubble option 2.1: a fan behind a soap ring", kind: "sketch", shape: "wide" },
        { src: `${D}sketch-dragon-side.webp`, caption: "Early pencil sketch of the dragon body", kind: "sketch", shape: "wide" },
        { src: `${D}pugh-matrix.webp`, caption: "The Pugh matrix: concept 5 scores 12, concept 2 scores 11, the walker −36", kind: "document", shape: "wide" },
      ],
    },
    {
      date: "Sept. 16 to Oct. 21, 2026",
      phase: "Concept choice",
      title: "Three concepts in CAD, scored on calculated criteria",
      summary:
        "Each kept concept was modelled in CAD. Louis modelled and presented the Dragon Bot. A weighted decision matrix then scored all three on 9 criteria, some calculated, some measured on the models.",
      points: [
        "Travel time came from rolling resistance: F = Crr·m·g, torque per motor T = F·r / n, speed from the motor curve scaled from 6 V to 3.7 V, then t = 2.58 m / v.",
        "Crr was 0.02 for wheels, 0.10 for tracks and 0.032 for wheels with casters.",
        "Each criterion scores 100, 80, 40 or 0% of its weight.",
        "The omnidirectional concept won because no criterion scored 0%. The egg bonus only counts after a perfect mandatory run, so consistency was worth more than one strong function.",
        "The final design kept ideas from the two losers: one battery near the drive axle and an egg tube under the tail.",
      ],
      tables: [
        {
          caption: "Weighted decision matrix, RP2 (CdC étape 2, MatriceDécision, rev. Oct. 5)",
          head: ["Criterion (weight)", "Dragon Bot", "Tracked", "Omnidirectional"],
          rows: [
            ["Travel time over 2.58 m (10)", "31.4 s → 0", "7.3 s → 8", "7.0 s → 8"],
            ["Bubbles per try (12.5)", "12 → 10", "15 → 12.5", "12 → 10"],
            ["Wing cycle (12.5)", "1 s → 12.5", "3 s → 5", "2 s → 10"],
            ["Egg lands in target (10)", "Off track → 0", "Stays → 10", "Bounces out → 8"],
            ["Parts removed for battery (7.5)", "0 → 7.5", "3 → 3", "2 → 6"],
            ["Machined parts (10)", "5 → 8", "10 → 4", "6 → 8"],
            ["Mass (12.5)", "1,400 g → 5", "540 g → 12.5", "1,200 g → 10"],
            ["Distinct parts (12.5)", "14 → 10", "24 → 5", "19 → 10"],
            ["High-strength parts (12.5)", "35% → 0", "0 to 10% → 0", "45% → 5"],
            ["Total / 100", "53", "60", "75"],
          ],
        },
      ],
      iterations: [
        { name: "Dragon Bot (concept 2)", summary: "4-wheel differential drive, stepper wings, X-frame mouth, rear egg tube. Modelled by Louis, estimated at $261.", verdict: "dropped", reason: "A 31.4 s travel time and an egg that leaves the track scored 0 on two criteria. Total 53.", media: { src: `${D}concept-dragon-bot.webp`, caption: "Dragon Bot concept in CAD", kind: "render", shape: "wide" } },
        { name: "Tracked (concept 4)", summary: "Tracks, patent bubble blades, a crank and rod for the wings, an egg tube.", verdict: "dropped", reason: "Lightest at 540 g, but 3 s wing cycles, 24 distinct parts and 10 machined parts. Total 60.", media: { src: `${D}concept-tracked.webp`, caption: "Tracked concept in CAD", kind: "render", shape: "wide" } },
        { name: "Omnidirectional (concept 5)", summary: "Two driven wheels with two ball casters, wings on one motor and rod, a belly trapdoor.", verdict: "kept", reason: "No criterion at 0%. Total 75.", media: { src: `${D}concept-omni.webp`, caption: "Omnidirectional concept in CAD", kind: "render", shape: "wide" } },
      ],
    },
    {
      date: "Oct. 15, 2026",
      phase: "Rotation lab",
      title: "20 timed spins decided the drive",
      summary:
        "A first rig with 4 TT motors on a hardboard plate spun in place while the team varied motor power (70 to 100%), driven wheels (2 or 4) and added mass (150 to 450 g). JMP fitted a small neural network to the 20 runs.",
      points: [
        "The fit reached R² = 0.955, with a mean error of 1.39 s.",
        "The profiler put the optimum at 100% power, 4 driven wheels and 150 g, for a predicted 3.48 s per turn.",
        "The two runs at that setting took 4.04 s and 3.93 s.",
        "A validation run at 80% power, 2 wheels and 300 g took 13.29 s against 13.25 s predicted.",
        "The rig worked, so the final robot kept 4 driven wheels instead of the concept's 2 wheels and 2 casters.",
      ],
      calcs: [
        {
          title: "What driving all 4 wheels buys",
          given: ["Runs 6, 2 and 11: 100% power, 450 g added", "2 driven wheels: 12.23 s", "4 driven wheels: 6.28 s and 7.06 s"],
          steps: ["Mean with 4 wheels = (6.28 + 7.06) / 2 = 6.67 s", "Ratio = 12.23 / 6.67 = 1.83"],
          result: "Driving all 4 wheels made the 360° turn about 1.8 times faster at full load.",
          source: "RP2 deck, rotation lab data table (slides 42 to 50)",
          proof: { src: `${D}rotation-trials.webp`, caption: "The 20 runs: power, driven wheels, added mass and time for one turn", kind: "screenshot" },
        },
      ],
      media: [
        { src: `${D}drive-test-rig.webp`, caption: "The test rig: ESP32 on a breadboard, 3 × AA pack, 4 TT motors and bags of rice as ballast", kind: "photo", shape: "tall" },
        { src: `${D}rotation-optimum.webp`, caption: "JMP prediction profiler at the optimum: 100% power, 4 wheels, 150 g, 3.48 s", kind: "chart", shape: "wide" },
      ],
    },
    ...buildStages,
  ],
  sources: [
    "RP1 report and spec workbook: spec sheet, morphological chart, Pugh matrix (French, translated)",
    "RP2 deck and spec workbook: concept CAD, decision matrix, rotation lab data (French, translated)",
    "RP3 report of Nov. 18, 2026: structure, hand calculations, wing tests, performance, BOM (French, translated)",
    "Assembly drawings A, B, C and detail drawings 002, 004, 040; laser-cut layout",
    "ESP32 firmware repo: main.cpp, README and the 7 commits of Nov. 13 to Dec. 3, 2026",
    "User spec booklet (cahier de spécifications) of Dec. 3, 2026: functions, data sheet, use, troubleshooting, spare parts, environmental review (French, translated)",
    "Team task list of Nov. 19, 2026 and the time sheets",
    "Louis's photos of the build and the assembled robot",
  ],
};

export default dive;
