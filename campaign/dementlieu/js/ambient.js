// Ambient floating golden stardust motes & gentle Web Audio harp-pad toggle
export function initAmbient() {
  const canvas = document.getElementById("motes");
  const ctx = canvas.getContext("2d");
  let w = 0;
  let h = 0;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize, { passive: true });

  const motes = Array.from({ length: 46 }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: Math.random() * 1.7 + 0.45,
    v: Math.random() * 0.35 + 0.12,
    s: Math.random() * 6.28,
    gold: Math.random() > 0.35,
  }));

  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let raf = null;
    const draw = (t) => {
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.y -= m.v;
        m.x += Math.sin(t / 2200 + m.s) * 0.28;
        if (m.y < -6) {
          m.y = h + 6;
          m.x = Math.random() * w;
        }
        ctx.fillStyle = m.gold ? "rgba(243, 207, 124, 0.48)" : "rgba(126, 194, 255, 0.34)";
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && raf) {
        cancelAnimationFrame(raf);
        raf = null;
      } else if (!document.hidden && !raf) {
        raf = requestAnimationFrame(draw);
      }
    });
  }

  // Optional gentle synthetic harmonic pad (zero external MP3 dependency)
  const btn = document.getElementById("ambienceBtn");
  let audioCtx = null;
  let masterGain = null;

  btn.addEventListener("click", () => {
    const active = btn.getAttribute("aria-pressed") === "true";
    if (!active) {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.0001;
        masterGain.connect(audioCtx.destination);

        // Warm D-major9 heroic fantasy chord drone
        [146.83, 220.0, 293.66, 369.99, 440.0].forEach((freq, i) => {
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = i % 2 === 0 ? "sine" : "triangle";
          osc.frequency.value = freq;
          g.gain.value = 0.018 / (i * 0.45 + 1);
          osc.connect(g);
          g.connect(masterGain);
          osc.start();
        });
      }
      audioCtx.resume();
      masterGain.gain.exponentialRampToValueAtTime(0.9, audioCtx.currentTime + 1.2);
      btn.setAttribute("aria-pressed", "true");
    } else if (audioCtx && masterGain) {
      masterGain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.8);
      btn.setAttribute("aria-pressed", "false");
    }
  });
}
