// Ambient Chicago nocturnal rain streaks + optional dark synth-noir drone toggle
export function initAmbient() {
  const canvas = document.getElementById("ambientCanvas");
  const ctx = canvas.getContext("2d");
  let w = 0;
  let h = 0;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize, { passive: true });

  const drops = Array.from({ length: 65 }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    len: Math.random() * 18 + 10,
    vy: Math.random() * 4.5 + 3.2,
    red: Math.random() > 0.72,
  }));

  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let raf = null;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;
      for (const d of drops) {
        d.y += d.vy;
        d.x -= 0.45;
        if (d.y > h + 20) {
          d.y = -20;
          d.x = Math.random() * (w + 80);
        }
        ctx.strokeStyle = d.red ? "rgba(255, 46, 76, 0.22)" : "rgba(180, 200, 230, 0.14)";
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 1.5, d.y + d.len);
        ctx.stroke();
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

  // Dark minor-9th synth-noir sub-drone (Web Audio, zero external files)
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
        const filter = audioCtx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 340;
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.0001;
        filter.connect(masterGain);
        masterGain.connect(audioCtx.destination);

        [55.0, 82.41, 110.0, 130.81, 164.81].forEach((freq, i) => {
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = i === 0 ? "sawtooth" : "triangle";
          osc.frequency.value = freq;
          g.gain.value = 0.025 / (i * 0.6 + 1);
          osc.connect(g);
          g.connect(filter);
          osc.start();
        });
      }
      audioCtx.resume();
      masterGain.gain.exponentialRampToValueAtTime(0.85, audioCtx.currentTime + 1.1);
      btn.setAttribute("aria-pressed", "true");
    } else if (audioCtx && masterGain) {
      masterGain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.7);
      btn.setAttribute("aria-pressed", "false");
    }
  });
}
