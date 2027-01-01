// #kronika — Session Chronicle with Act banners, secret reveals, and scroll progress
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

function formatParagraphs(text) {
  return text
    .split("\n\n")
    .map(
      (p) =>
        `<p>${esc(p).replace(
          /\|\|(.+?)\|\|/g,
          '<span class="secret-span" tabindex="0" title="Kliknij, aby odtajnić">$1</span>'
        )}</p>`
    )
    .join("");
}

export function initChronicle(acts) {
  const section = document.getElementById("kronika");
  const container = document.getElementById("chron");
  const progressBar = document.getElementById("chronProgress");

  const totalSessions = acts.reduce((sum, a) => sum + a.sessions.length, 0);

  container.innerHTML =
    `<div class="chron-tools chron-rv">
      <span class="meta">Zapisane sesje wyprawy: ${totalSessions}</span>
      <button type="button" id="chronToggleAll">Rozwiń wszystko</button>
    </div>` +
    acts
      .map(
        (act, idx) =>
          `<div class="chron-act chron-rv">
            <b>${ROMAN[idx] || idx + 1}</b>
            <div>${esc(act.act)}<em>${esc(act.title)}</em></div>
          </div>` +
          act.sessions
            .map(
              (s) => `
              <details class="chron-rv" data-session="${esc(s.num)}">
                <summary>
                  <strong>${esc(s.title)}</strong>
                  <span class="meta">Sesja ${esc(s.num)}</span>
                  <i class="chron-seal" aria-hidden="true"></i>
                </summary>
                <div class="chron-body">
                  ${formatParagraphs(s.text)}
                  <span class="chron-tag">Akt ${ROMAN[idx] || idx + 1} · Faerûn / Enklawa</span>
                </div>
              </details>`
            )
            .join("")
      )
      .join("");

  container.addEventListener("click", (e) => {
    const secret = e.target.closest(".secret-span");
    if (secret) secret.classList.toggle("open");
  });

  container.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("secret-span")) {
      e.preventDefault();
      e.target.classList.toggle("open");
    }
  });

  let expanded = false;
  const toggleBtn = document.getElementById("chronToggleAll");
  toggleBtn.addEventListener("click", () => {
    expanded = !expanded;
    container.querySelectorAll("details").forEach((d) => {
      d.open = expanded;
    });
    container.querySelectorAll(".secret-span").forEach((s) => s.classList.toggle("open", expanded));
    toggleBtn.textContent = expanded ? "Zwiń wszystko" : "Rozwiń wszystko";
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      });
    },
    { root: section, threshold: 0.08 }
  );
  container.querySelectorAll(".chron-rv").forEach((el) => observer.observe(el));

  section.addEventListener(
    "scroll",
    () => {
      const ratio = section.scrollTop / Math.max(1, section.scrollHeight - section.clientHeight);
      progressBar.style.transform = `scaleX(${ratio})`;
    },
    { passive: true }
  );

  return {
    setVisible(visible) {
      progressBar.style.display = visible ? "block" : "none";
    },
    openSession(num) {
      const target = container.querySelector(`details[data-session="${CSS.escape(num)}"]`);
      if (!target) return;
      target.open = true;
      target.classList.add("in");
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    },
  };
}
