import { createGestureCandidate } from "./gesture-recognizer.js";

// Durations are in milliseconds. Use elapsed time because WLAN frame rates vary.
export function createOpticalGestures() {
  let motion, firstTap, previous, quietUntil = 0;

  function reset(now, pause = 350) {
    motion = firstTap = null;
    quietUntil = now + pause;
  }

  function propose(name, now) {
    reset(now, 950);
    return createGestureCandidate(name, { source: "camera", confidence: .5 });
  }

  function observe(sample, now) {
    const gap = now - previous;
    previous = now;
    if (sample.blocked || gap > 420) return reset(now);
    const { x, fromBottom } = sample;
    if (now < quietUntil) {
      if (x != null) quietUntil = Math.max(quietUntil, now + 160);
      return;
    }
    if (x != null) {
      if (!motion) {
        if (firstTap && (now - firstTap.end > 650 || Math.abs(firstTap.x - x) > .09)) return reset(now);
        motion = { start: now, origin: x, last: x, bottom: false, middle: false, samples: 0 };
      }
      motion.samples++;
      motion.bottom ||= fromBottom;
      motion.middle ||= x >= .57 && x <= .75;
      if (now - motion.start > 1300 || x < motion.last - .06
        || (motion.origin < .32 && Math.abs(x - motion.origin) > .08)) return reset(now);
      motion.last = x;
      return;
    }
    if (!motion) {
      if (firstTap && now - firstTap.end > 650) return propose("SINGLE_TAP_CONFIRM", now);
      return;
    }
    const done = motion;
    motion = null;
    const duration = now - done.start;
    if (!done.bottom) return reset(now);
    if (done.origin < .32 && duration >= 60 && duration <= 450) {
      if (firstTap) return propose("DOUBLE_TAP_TABLE", now);
      firstTap = { end: now, x: done.origin };
      return;
    }
    if (!firstTap && done.origin >= .35 && done.origin <= .52 && done.middle
      && done.last >= .82 && done.samples >= 3 && duration >= 200 && duration <= 1300) {
      return propose("HAND_SWEEP_OUT", now);
    }
    reset(now);
  }

  return { observe, reset, waiting: () => Boolean(firstTap) };
}
