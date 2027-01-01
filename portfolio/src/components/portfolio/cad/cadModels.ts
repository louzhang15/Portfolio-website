/**
 * Interactive CAD on case study pages. Each model is a GLB exported from the project's own CAD
 * (quantized with glTF-Transform, no decoder needed). Parts are matched to groups by mesh name prefix.
 */
export type CadGroup = { key: string; label: string; match: string[] };
/** bytes: file size, for the download percentage. size: the model's bounding-box diagonal in metres, used to frame the camera */
export type CadModel = { key: string; label: string; src: string; bytes: number; size: number; groups: CadGroup[] };
export type CadSet = { title: string; intro: string; fallback: string; models: CadModel[] };

export const CAD_SETS: Record<string, CadSet> = {
  "P-15": {
    title: "Explore the CAD",
    intro: "The final assembly from the SolidWorks model. Drag to orbit, scroll or pinch to zoom, and pull the parts apart to see inside.",
    fallback: "/media/dragon/final-render.webp",
    models: [
      {
        key: "robot",
        label: "Robot",
        src: "/media/dragon/3d/robot.glb",
        bytes: 1812096,
        size: 0.72,
        groups: [
          { key: "body", label: "Body and hatch", match: ["body_", "hatch_"] },
          { key: "head", label: "Head and bubbles", match: ["head", "bubble_"] },
          { key: "wings", label: "Wings", match: ["wing_"] },
          { key: "egg", label: "Egg drop", match: ["egg_"] },
          { key: "tail", label: "Tail", match: ["tail"] },
          { key: "electronics", label: "Electronics", match: ["controller_", "motor_driver", "battery_", "breadboard", "buck_"] },
          { key: "drive", label: "Drivetrain", match: ["wheel_", "motor_front", "motor_back", "motor_bracket"] },
          { key: "fasteners", label: "Fasteners", match: ["fasteners"] },
        ],
      },
      {
        key: "remote",
        label: "Remote",
        src: "/media/dragon/3d/remote.glb",
        bytes: 1289272,
        size: 0.34,
        groups: [
          { key: "base", label: "Base", match: ["remote_base"] },
          { key: "lid", label: "Lid", match: ["remote_lid"] },
        ],
      },
    ],
  },
};

export const groupOf = (model: CadModel, meshName: string) =>
  model.groups.find((g) => g.match.some((m) => meshName.startsWith(m)))?.key ?? null;
