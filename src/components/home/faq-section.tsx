"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Plus } from "lucide-react";
import { useState } from "react";

import { Reveal } from "@/components/animations/reveal";
import { Container, SectionHeading } from "@/components/layout/container";
import { FAQ_ITEMS } from "@/data/home-content";
import { cn } from "@/lib/utils";

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);
  const reducedMotion = useReducedMotion();

  return (
    <section id="faq" className="scroll-mt-20 bg-[#f1ece3] py-24 sm:py-32">
      <Container>
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <Reveal>
              <SectionHeading
                eyebrow="Frequently asked questions"
                title="Clarity before you explore."
                description="How the demonstration search, local forms, 3D scenes and map behave."
              />
            </Reveal>
          </div>
          <div className="lg:col-span-8">
            <Reveal delay={0.08}>
              <div className="border-b border-midnight/15">
                {FAQ_ITEMS.map((item) => {
                  const open = openId === item.id;
                  return (
                    <article key={item.id} className="border-t border-midnight/15">
                      <h3>
                        <button
                          type="button"
                          onClick={() => setOpenId(open ? null : item.id)}
                          aria-expanded={open}
                          aria-controls={`faq-panel-${item.id}`}
                          className="flex w-full items-center justify-between gap-6 py-6 text-left"
                        >
                          <span className="font-display text-2xl leading-snug text-midnight sm:text-3xl">
                            {item.question}
                          </span>
                          <Plus
                            aria-hidden="true"
                            className={cn(
                              "h-5 w-5 shrink-0 text-champagne transition-transform duration-300",
                              open && "rotate-45",
                            )}
                          />
                        </button>
                      </h3>
                      <AnimatePresence initial={false}>
                        {open ? (
                          <motion.div
                            id={`faq-panel-${item.id}`}
                            role="region"
                            initial={reducedMotion ? false : { height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={reducedMotion ? undefined : { height: 0, opacity: 0 }}
                            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <p className="max-w-3xl pb-7 text-sm leading-8 text-charcoal/70">
                              {item.answer}
                            </p>
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </article>
                  );
                })}
              </div>
            </Reveal>
          </div>
        </div>
      </Container>
    </section>
  );
}

export default FaqSection;