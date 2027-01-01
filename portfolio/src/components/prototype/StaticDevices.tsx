"use client";

import { useMotionValue } from "framer-motion";
import { Phone, Watch, type Motion } from "./devices";
import { HERO_BODY, HeroActions, HeroName, HeroShelf } from "./stage";

const SKILLS: [string, string[]][] = [
  ["Software", ["Python", "TypeScript", "React", "Next.js", "LLM agents", "SQL"]],
  ["Mechanical design", ["SolidWorks", "CATIA V5", "GD&T", "DFM / DFA", "FEA (Ansys)"]],
  ["Electronics", ["Arduino", "ESP32", "Raspberry Pi", "ROS 2", "PLC / HMI"]],
  ["Manufacturing", ["CNC machining", "Root-cause analysis", "Equipment design"]],
];

/** Reduced motion: the watch and phone chapters as still, assembled devices. */
export function StaticIntro({ id }: { id: string }) {
  const zero = useMotionValue(0);
  const one = useMotionValue(1);
  const m: Motion = { spread: zero, fade: one, tilt: zero, dive: zero };
  return (
    <section id={id} data-theme="light" className="white relative overflow-hidden">
      <div aria-hidden className="scene absolute inset-0" />
      <div className="relative mx-auto flex min-h-[100svh] max-w-[1480px] flex-col justify-end gap-8 px-6 pb-10 pt-24 md:px-10 xl:px-16">
        <div className="grid flex-1 items-center gap-12 lg:grid-cols-2">
          <div className="relative z-10">
            <HeroName text="Louis Zhang" />
            <p className="mt-6 max-w-[28rem] text-base text-[var(--text)]">{HERO_BODY}</p>
            <div className="mt-8 flex flex-wrap gap-4">
              <HeroActions />
            </div>
          </div>
          <div className="flex justify-center max-lg:py-20 lg:scale-[1.8]">
            <Watch m={m} notif={zero} />
          </div>
        </div>
        <div className="relative z-10">
          <HeroShelf />
        </div>
      </div>
    </section>
  );
}

export function StaticSkills({ id }: { id: string }) {
  const zero = useMotionValue(0);
  const one = useMotionValue(1);
  const m: Motion = { spread: zero, fade: one, tilt: zero, dive: zero };
  return (
    <section id={id} data-theme="light" className="white px-6 md:px-10 xl:px-16 py-28">
      <div className="mx-auto grid max-w-[1352px] items-center gap-12 lg:grid-cols-2">
        <div>
          <h2 className="reveal-heading text-title">
<span className="block">What I work with.</span>
</h2>
          <dl className="mt-8 space-y-6">
            {SKILLS.map(([area, tools]) => (
              <div key={area}>
                <dt className="text-base font-medium">{area}</dt>
                <dd className="mt-2 flex flex-wrap gap-2">
                  {tools.map((t) => (
                    <span key={t} className="tag">
                      {t}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex justify-center">
          <Phone m={m} lockOn={zero} homeOn={one} codeOn={zero} screwsOut={zero} progress={one} />
        </div>
      </div>
    </section>
  );
}
