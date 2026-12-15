// Pick the line most worth showing: the longest non-host line of dialogue.
function pullQuote(transcript) {
  const lines = transcript.split("\n").map(l => l.trim()).filter(Boolean);
  const own = lines.filter(l => !/^(HOST|MIKE|MARTY|DEREK|SINEAD|KATHRYN|NUALA|SON)\b/.test(l))
    .map(l => l.replace(/^[A-Z' ]+:\s*/, ""));
  const pool = own.length ? own : [transcript.replace(/\s+/g, " ")];
  return pool.reduce((a, b) => (b.length > a.length ? b : a));
}

// Host lines are plain; a run of lines by the same other speaker becomes one quotation.
function renderQuote(el, lines, context) {
  if (context) {
    const p = document.createElement("p");
    p.className = "context";
    p.textContent = context;
    el.appendChild(p);
  }
  const groups = [];
  for (const l of lines) {
    const last = groups[groups.length - 1];
    if (last && last.who === l.who && l.who !== "host") last.texts.push(l.text);
    else groups.push({ who: l.who, texts: [l.text] });
  }
  for (const g of groups) {
    const p = document.createElement("p");
    if (g.who === "host") {
      p.className = "host";
      p.textContent = g.texts.join(" ");
    } else {
      p.className = "said";
      if (g.who !== "contestant") {
        const label = document.createElement("span");
        label.className = "who";
        label.textContent = g.who;
        p.appendChild(label);
      }
      p.appendChild(document.createTextNode(`“${g.texts.join(" … ")}”`));
    }
    el.appendChild(p);
  }
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];

// "1995-12-09" -> "9 December 1995"; a bare year is shown as is.
function fmtDate(d) {
  if (!d) return null;
  const [y, m, day] = d.split("-");
  return m ? `${+day} ${MONTHS[+m - 1]} ${y}` : y;
}

function fmtTime(t) {
  t = Math.floor(t);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

function toggle(div, c) {
  const open = div.querySelector(".video");
  document.querySelectorAll(".video").forEach(v => v.remove());
  if (open) return;
  const v = document.createElement("div");
  v.className = "video";
  v.innerHTML = `<iframe src="https://www.youtube.com/embed/${c.video_id}?start=${Math.floor(c.start)}&end=${Math.ceil(c.end)}&autoplay=1&rel=0" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
  div.appendChild(v);
}

fetch("clips.json", { cache: "no-store" }).then(r => r.json()).then(clips => {
  const list = document.getElementById("list");
  for (const c of clips) {
    const div = document.createElement("div");
    div.className = "clip";
    const q = document.createElement("div");
    q.className = "quote";
    renderQuote(q, c.quote_lines.length ? c.quote_lines : [{ who: "contestant", text: pullQuote(c.transcript) }], c.context);
    q.onclick = () => toggle(div, c);
    const meta = document.createElement("div");
    meta.className = "meta";
    const who = [c.name, fmtDate(c.broadcast_date)].filter(Boolean).join(" · ");
    meta.innerHTML = `${who ? who + " · " : ""}<a href="${c.source_url}" target="_blank" rel="noopener">YouTube ${fmtTime(c.start)}</a>`;
    const thumb = document.createElement("img");
    thumb.className = "thumb";
    thumb.src = `thumbs/${c.id}.jpg`;
    thumb.alt = "";
    thumb.onclick = () => toggle(div, c);
    const row = document.createElement("div");
    row.className = "row";
    const text = document.createElement("div");
    text.className = "text";
    text.append(q, meta);
    row.append(thumb, text);
    div.append(row);
    list.appendChild(div);
  }
});
