"use client";

import { Code2, Cog, Rocket, UserRound } from "lucide-react";

const skills = [
  "Next.js", "React", "TypeScript", "Python", "Node.js", "SQL",
  "SolidWorks", "CATIA V5", "AutoCAD", "Arduino", "Raspberry Pi", "ROS 2",
  "FEA", "GD&T", "PLC",
];

export default function About() {
  return (
    <section id="bio" className="pt-32 pb-20 px-6">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-16 lg:grid-cols-2 lg:gap-24 items-center">

          {/* Text */}
          <div>
            <h2 className="font-headline text-4xl font-extrabold text-[var(--color-on-surface)] mb-6 leading-tight">
              Engineer who builds<br />
              <span className="text-[var(--color-primary)]">end-to-end.</span>
            </h2>
            <div className="space-y-4 text-[var(--color-on-surface-variant)] leading-relaxed">
              <p>
                I&apos;m Louis, a Mechanical Engineering Student at Polytechnique Montréal. I bridge the gap between hardware and software, from designing lunar transport systems with CATIA to building full-stack apps with Next.js.
              </p>
              <p>
                I&apos;ve interned at Tesla&apos;s LFP cell factory, Lockheed Martin, and the City of Montréal. On the competition circuit, I&apos;ve won hackathon awards at HackHarvard, ConUHacks, and RoboHacks.
              </p>
              <p>
                My portfolio is also a 3D driving game: drive through the stops to open each project.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap gap-2">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] px-3 py-1 text-xs font-medium text-[var(--color-on-surface-variant)]"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Avatar / visual */}
          <div className="flex justify-center">
            <div className="relative w-72 h-72 lg:w-96 lg:h-96">
              {/* Decorative rings */}
              <div className="absolute inset-0 rounded-full border-2 border-dashed border-[var(--color-primary)]/20 animate-spin" style={{ animationDuration: "20s" }} />
              <div className="absolute inset-6 rounded-full border border-[var(--color-primary)]/10" />

              {/* Center orb */}
              <div
                className="absolute inset-8 rounded-full flex items-center justify-center text-[var(--color-primary)]"
                style={{
                  background: `radial-gradient(circle, var(--color-surface-container) 0%, var(--color-surface-container-low) 100%)`,
                  border: `2px solid var(--color-outline-variant)`,
                  boxShadow: "0 0 40px rgba(0,101,111,0.15), inset 0 2px 20px rgba(255,255,255,0.1)",
                }}
              >
                <UserRound className="h-24 w-24 lg:h-32 lg:w-32" strokeWidth={1.5} aria-hidden="true" />
              </div>

              {/* Floating skill badges */}
              <div className="inline-flex items-center gap-1.5 absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-[var(--color-primary)] px-3 py-1 text-xs font-medium text-white shadow-lg">
                <Cog className="h-3.5 w-3.5" aria-hidden="true" />
                Engineering
              </div>
              <div className="inline-flex items-center gap-1.5 absolute top-1/4 -right-2 rounded-full bg-[var(--color-surface-container-highest)] px-3 py-1 text-xs font-medium text-[var(--color-on-surface)] shadow border border-[var(--color-outline-variant)]">
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                Software
              </div>
              <div className="inline-flex items-center gap-1.5 absolute bottom-1/4 -left-4 rounded-full bg-[var(--color-secondary-container)] px-3 py-1 text-xs font-medium text-[var(--color-on-secondary-container)] shadow">
                <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
                Space
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
