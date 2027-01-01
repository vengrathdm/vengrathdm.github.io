// #kronika — Adapted Legends of Barovia layout (search + quick-jump stitch + Act-colored card grid)
const ACT_COLORS = ["#2f6bb8", "#a8283b", "#2d7d64", "#9c7026"];

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

function highlight(text, query) {
  const safe = esc(text);
  if (!query) return safe;
  const rx = new RegExp(`(${esc(query).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
  return safe.replace(rx, "<mark>$1</mark>");
}

function formatBody(text, query) {
  return text
    .split("\n\n")
    .map((p) => {
      const rendered = p
        .split(/(\|\|.+?\|\|)/g)
        .map((part) => {
          if (part.startsWith("||") && part.endsWith("||")) {
            const inner = part.slice(2, -2);
            return `<span class="secret-span" tabindex="0" title="Kliknij, aby odtajnić">${highlight(inner, query)}</span>`;
          }
          return highlight(part, query);
        })
        .join("");
      return `<p>${rendered}</p>`;
    })
    .join("");
}

export function initChronicle(acts) {
  const section = document.getElementById("kronika");
  const searchInput = document.getElementById("chronSearch");
  const countEl = document.getElementById("chronCount");
  const kickerEl = document.getElementById("chronKicker");
  const stitchEl = document.getElementById("chronStitch");
  const actsEl = document.getElementById("chronActs");
  const progressBar = document.getElementById("chronProgress");

  // Flatten sessions with sequential index & Act color
  let seq = 0;
  const structuredActs = acts.map((act, actIdx) => {
    const color = ACT_COLORS[actIdx % ACT_COLORS.length];
    const startSeq = seq + 1;
    const sessions = act.sessions.map((s) => {
      seq += 1;
      return { ...s, seq, actColor: color, actLabel: act.act };
    });
    const endSeq = seq;
    return {
      ...act,
      color,
      rangeLabel: startSeq === endSeq ? `SESJA ${startSeq}` : `SESJE ${startSeq}–${endSeq}`,
      sessions,
    };
  });

  const allSessions = structuredActs.flatMap((a) => a.sessions);
  const openSet = new Set();

  if (kickerEl) {
    kickerEl.textContent = `Kronika drużyny · ${allSessions.length} sesji`;
  }

  // Build quick-jump numbered stitch buttons
  stitchEl.innerHTML = allSessions
    .map(
      (s) =>
        `<button type="button" data-seq="${s.seq}" style="--act-color:${s.actColor}" title="Sesja ${s.seq}: ${esc(s.title)}" aria-label="Sesja ${s.seq}: ${esc(s.title)}">${s.seq}</button>`
    )
    .join("");

  function focusCard(seqNum) {
    const card = document.getElementById(`chron-s${seqNum}`);
    if (!card) return;
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.classList.add("is-highlighted");
    setTimeout(() => card.classList.remove("is-highlighted"), 1400);
  }

  stitchEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-seq]");
    if (!btn) return;
    focusCard(Number(btn.dataset.seq));
  });

  function render() {
    const query = searchInput.value.trim();
    const ql = query.toLowerCase();
    let matchedCount = 0;

    const html = structuredActs
      .map((act) => {
        const items = act.sessions.filter(
          (s) => !ql || `${s.num} ${s.seq} ${s.title} ${s.text}`.toLowerCase().includes(ql)
        );
        matchedCount += items.length;
        if (!items.length) return "";

        return `
          <div class="chron-act-block">
            <div class="chron-act-head" style="--act-color:${act.color}">
              <h3>${esc(act.act)} · ${esc(act.title)}<small>${act.rangeLabel}</small></h3>
            </div>
            <div class="chron-grid">
              ${items
                .map((s) => {
                  const isOpen = openSet.has(s.seq);
                  const needsToggle = s.text.length > 210;
                  return `
                    <article class="chron-card${isOpen ? " open" : ""}" id="chron-s${s.seq}" data-roman="${esc(s.num)}" style="--act-color:${s.actColor}">
                      <div class="chron-num">${String(s.seq).padStart(2, "0")}</div>
                      <h4>${highlight(s.title, query)}</h4>
                      <div class="chron-card__body">${formatBody(s.text, query)}</div>
                      <div class="chron-card__ft">
                        ${
                          needsToggle
                            ? `<button type="button" class="chron-more" data-seq="${s.seq}">${isOpen ? "Zwiń" : "Czytaj dalej"}</button>`
                            : ""
                        }
                        <span class="chron-badge">Sesja ${esc(s.num)}</span>
                      </div>
                    </article>`;
                })
                .join("")}
            </div>
          </div>`;
      })
      .join("");

    actsEl.innerHTML = html || '<div class="chron-empty">Brak sesji pasujących do zapytania.</div>';
    countEl.textContent = `${matchedCount} / ${allSessions.length} SESJI`;

    stitchEl.querySelectorAll("button[data-seq]").forEach((btn) => {
      btn.classList.toggle("off", Boolean(ql) && !document.getElementById(`chron-s${btn.dataset.seq}`));
    });
  }

  actsEl.addEventListener("click", (e) => {
    const moreBtn = e.target.closest(".chron-more");
    if (moreBtn) {
      const seqNum = Number(moreBtn.dataset.seq);
      if (openSet.has(seqNum)) openSet.delete(seqNum);
      else openSet.add(seqNum);
      const card = document.getElementById(`chron-s${seqNum}`);
      if (card) card.classList.toggle("open", openSet.has(seqNum));
      moreBtn.textContent = openSet.has(seqNum) ? "Zwiń" : "Czytaj dalej";
      return;
    }

    const secret = e.target.closest(".secret-span");
    if (secret) secret.classList.toggle("open");
  });

  actsEl.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("secret-span")) {
      e.preventDefault();
      e.target.classList.toggle("open");
    }
  });

  searchInput.addEventListener("input", render);

  section.addEventListener(
    "scroll",
    () => {
      const ratio = section.scrollTop / Math.max(1, section.scrollHeight - section.clientHeight);
      progressBar.style.transform = `scaleX(${ratio})`;
    },
    { passive: true }
  );

  render();

  return {
    setVisible(visible) {
      progressBar.style.display = visible ? "block" : "none";
    },
    openSession(romanOrNum) {
      if (searchInput.value.trim()) {
        searchInput.value = "";
        render();
      }
      const match = allSessions.find((s) => s.num === romanOrNum || String(s.seq) === String(romanOrNum));
      if (!match) return;
      openSet.add(match.seq);
      render();
      focusCard(match.seq);
    },
  };
}
