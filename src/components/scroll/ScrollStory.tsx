import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SCENE_CONFIG } from '../../config/sceneConfig';
import type { SharedSceneMotion } from '../animation/motionState';

gsap.registerPlugin(ScrollTrigger);

interface ScrollStoryProps {
  motionRef: React.MutableRefObject<SharedSceneMotion>;
  reducedMotion?: boolean;
  onScrollActiveChange?: (active: boolean) => void;
}

/**
 * Scroll-driven storytelling below the hero while the 3D bottle stays pinned.
 * Uses GSAP ScrollTrigger with scrub to animate camera & rotation fields directly
 * on the shared mutable motionRef (zero React per-frame re-renders).
 */
export function ScrollStory({
  motionRef,
  reducedMotion = false,
  onScrollActiveChange,
}: ScrollStoryProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeSection, setActiveSection] = useState<number>(-1);
  const lastActiveRef = useRef<number>(-1);
  const lastScrollActiveRef = useRef<boolean>(false);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const m = motionRef.current;
    const isDesktop = () => window.innerWidth >= 768;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: track,
          start: 'top top',
          end: 'bottom bottom',
          scrub: reducedMotion ? false : 0.65,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            m.scrollProgress = p;
            const active = p > 0.035;
            m.scrollActive = active;

            if (active !== lastScrollActiveRef.current) {
              lastScrollActiveRef.current = active;
              onScrollActiveChange?.(active);
            }

            let nextSection = -1;
            if (p >= 0.06 && p < 0.36) nextSection = 0;
            else if (p >= 0.36 && p < 0.66) nextSection = 1;
            else if (p >= 0.66) nextSection = 2;

            if (nextSection !== lastActiveRef.current) {
              lastActiveRef.current = nextSection;
              setActiveSection(nextSection);
            }
          },
        },
      });

      if (!reducedMotion) {
        // 0.00 -> 0.34: Section 1 — SOURCE (mountains & mist prominent, wide alpine framing)
        tl.to(
          m,
          {
            scrollCamZFactor: 1.08,
            scrollCamY: -0.05,
            scrollCamX: () => (isDesktop() ? 0.55 : 0),
            scrollTargetX: () => (isDesktop() ? -0.32 : 0),
            scrollTargetY: 0.02,
            scrollRotY: 0.18,
            duration: 0.34,
            ease: 'sine.inOut',
          },
          0
        );

        // 0.34 -> 0.66: Section 2 — PURITY (close-up on crystalline water volume & bubbles)
        tl.to(
          m,
          {
            scrollCamZFactor: 0.68,
            scrollCamY: 0.28,
            scrollCamX: () => (isDesktop() ? -0.45 : 0),
            scrollTargetX: () => (isDesktop() ? 0.24 : 0),
            scrollTargetY: 0.32,
            scrollRotY: Math.PI * 0.32,
            duration: 0.32,
            ease: 'sine.inOut',
          },
          0.34
        );

        // 0.66 -> 0.82: Section 3a — PACKAGING (turn smoothly to crisp front mountain label)
        tl.to(
          m,
          {
            scrollCamZFactor: 0.82,
            scrollCamY: 0.06,
            scrollCamX: () => (isDesktop() ? 0.52 : 0),
            scrollTargetX: () => (isDesktop() ? -0.30 : 0),
            scrollTargetY: 0.04,
            scrollRotY: 0,
            duration: 0.16,
            ease: 'power2.inOut',
          },
          0.66
        );

        // 0.82 -> 1.00: Section 3b — PACKAGING BACK (180° reveal of back info label)
        tl.to(
          m,
          {
            scrollCamZFactor: 0.84,
            scrollCamY: 0.08,
            scrollCamX: () => (isDesktop() ? 0.52 : 0),
            scrollTargetX: () => (isDesktop() ? -0.30 : 0),
            scrollTargetY: 0.04,
            scrollRotY: Math.PI,
            duration: 0.18,
            ease: 'power2.inOut',
          },
          0.82
        );
      }
    }, track);

    const handleResize = () => ScrollTrigger.refresh();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      ctx.revert();
    };
  }, [motionRef, onScrollActiveChange, reducedMotion]);

  const sections = SCENE_CONFIG.scrollStory.sections;

  const scrollToSection = (index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const total = track.scrollHeight - window.innerHeight;
    const targets = [0.22, 0.52, 0.90];
    const y = Math.max(0, total * (targets[index] ?? 0));
    window.scrollTo({ top: y, behavior: 'smooth' });
  };

  return (
    <div ref={trackRef} className="story-track">
      {/* Hero section spacer (100dvh) with subtle scroll cue */}
      <section className="story-hero-spacer" aria-label="Interactive 3D Bottle Hero">
        <button
          type="button"
          className="scroll-cue"
          onClick={() => scrollToSection(0)}
          aria-label="Scroll down to explore ZENVIA story"
        >
          <span>Explore Mountain Story</span>
          <span className="scroll-cue-arrow" aria-hidden="true">
            ↓
          </span>
        </button>
      </section>

      {/* Section 1: Source */}
      <section
        id="story-source"
        className={`story-section ${activeSection === 0 ? 'is-visible' : ''}`}
        aria-labelledby="heading-source"
      >
        <div className="story-card story-card-left">
          <span className="story-eyebrow">{sections[0].eyebrow}</span>
          <h2 id="heading-source" className="story-heading">
            {sections[0].title}
          </h2>
          <p className="story-body">{sections[0].body}</p>
        </div>
      </section>

      {/* Section 2: Purity */}
      <section
        id="story-purity"
        className={`story-section ${activeSection === 1 ? 'is-visible' : ''}`}
        aria-labelledby="heading-purity"
      >
        <div className="story-card story-card-right">
          <span className="story-eyebrow">{sections[1].eyebrow}</span>
          <h2 id="heading-purity" className="story-heading">
            {sections[1].title}
          </h2>
          <p className="story-body">{sections[1].body}</p>
        </div>
      </section>

      {/* Section 3: Packaging / Label */}
      <section
        id="story-packaging"
        className={`story-section story-section-tall ${activeSection === 2 ? 'is-visible' : ''}`}
        aria-labelledby="heading-packaging"
      >
        <div className="story-card story-card-left">
          <span className="story-eyebrow">{sections[2].eyebrow}</span>
          <h2 id="heading-packaging" className="story-heading">
            {sections[2].title}
          </h2>
          <p className="story-body">{sections[2].body}</p>
          <button
            type="button"
            className="story-top-btn"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            ↑ Back to Interactive Studio
          </button>
        </div>
      </section>
    </div>
  );
}
