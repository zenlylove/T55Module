(() => {
  const D = window.T55;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MOD = Object.fromEntries(D.MODULES.map((m) => [m.id, m]));
  const CHOOSABLE = D.MODULES.filter((m) => !m.fixed);
  const CHOOSERS = D.MEMBERS.filter((n) => n !== D.LEAD);
  const fmtDate = (iso) => { const [y, m, d] = iso.split("-"); return `${d}/${m}`; };
  const WD = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  const wd = (iso) => WD[new Date(iso + "T00:00:00+07:00").getDay()];
  const todayISO = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // giờ VN
  const ghBase = `https://github.com/${D.REPO}`;
  const newIssueURL = (title, body) => `${ghBase}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;

  // ---------- tabs ----------
  function route() {
    const id = (location.hash || "#overview").slice(1);
    $$(".page").forEach((p) => p.classList.toggle("on", p.id === id));
    $$("#tabs a").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + id));
    if (["results", "progress"].includes(id)) loadGitHub();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);

  // ---------- countdown ----------
  const left = Math.ceil((new Date(D.DEADLINE + "T12:00:00+07:00") - Date.now()) / 86400e3);
  $("#countdown").innerHTML = `<span class="small">Nộp trước 12h ${fmtDate(D.DEADLINE)}</span><b>${Math.max(left, 0)} ngày</b>`;
  $$(".repo").forEach((e) => (e.innerHTML = `<a href="${ghBase}" target="_blank">${esc(D.REPO)}</a>`));

  // ---------- overview go/no-go ----------
  $("#gonogo").innerHTML = D.GO_NOGO.map((x) => `<tr><th>${esc(x.k)}</th><td>${esc(x.v)}</td></tr>`).join("");

  // ---------- module cards ----------
  const stars = (n) => "●".repeat(n) + "○".repeat(5 - n);
  $("#moduleList").innerHTML = D.MODULES.map((m) => `
    <article class="mod" style="border-left-color:${m.color}" id="mod-${m.id}">
      <div class="mod-head">
        <h3><span style="color:${m.color}">${m.id}</span> · ${esc(m.name)}</h3>
        <div><span class="badge">${esc(m.role)}</span><span class="badge">Độ khó ${stars(m.difficulty)}</span><span class="badge">⏱ ${esc(m.hours)}</span></div>
      </div>
      <p class="mission">${esc(m.mission)}</p>
      <div class="small muted"><b>Nhận:</b> ${esc(m.inputs)} &nbsp;·&nbsp; <b>Bàn giao:</b> ${esc(m.outputs)}</div>
      <div class="small muted" style="margin-top:4px"><b>Kỹ năng cần:</b> ${m.skills.map((k) => esc(D.SKILLS[k])).join(" · ")}</div>
      <div class="cols">
        <div>
          <div class="label">Hướng đi</div>
          ${m.approaches.map((a) => `<div class="appr ${a.rec ? "rec" : ""}">
            <div class="n">${a.rec ? "★ " : ""}${esc(a.name)}</div>
            <div class="small">${esc(a.desc)}</div>
            <div class="pc"><span class="p">+ ${esc(a.pros)}</span><br><span class="c">− ${esc(a.cons)}</span></div></div>`).join("")}
          <div class="label">Cần chốt / nguyên tắc</div>
          <ul class="tight small">${m.decisions.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
          <div class="label">Rủi ro đã biết</div>
          <ul class="tight small">${m.risks.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        </div>
        <div>
          <div class="label">Task & Definition of Done</div>
          <ul class="tasklist">${m.tasks.map((t) => `<li><b>${t.id}</b> ${esc(t.title)}${t.status ? ` <span class="small">${{ done: "✅", doing: "🟡", todo: "⬜" }[t.status]}</span>` : ""}${t.note ? `<div class="small muted">${esc(t.note)}</div>` : ""}<span class="due">hạn ${wd(t.due)} ${fmtDate(t.due)}</span>
            <details><summary>DoD</summary><ul>${t.dod.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></details></li>`).join("")}</ul>
        </div>
      </div>
    </article>`).join("");

  // ---------- choose form ----------
  const f = $("#chooseForm");
  f.name.innerHTML = `<option value="">— chọn —</option>` + CHOOSERS.map((n) => `<option>${esc(n)}</option>`).join("");
  const modOpts = `<option value="">— chọn —</option>` + CHOOSABLE.map((m) => `<option value="${m.id}">${m.id} · ${esc(m.role)}</option>`).join("");
  f.nv1.innerHTML = modOpts; f.nv2.innerHTML = modOpts;
  $("#skillInputs").innerHTML = Object.entries(D.SKILLS).map(([k, label]) => `
    <div class="skillrow"><span>${esc(label)}</span><span class="dots">${[1, 2, 3, 4, 5].map((v) =>
      `<input type="radio" name="sk_${k}" id="sk_${k}_${v}" value="${v}" ${v === 3 ? "checked" : ""}><label for="sk_${k}_${v}">${v}</label>`).join("")}</span></div>`).join("");

  function formData() {
    const skills = Object.fromEntries(Object.keys(D.SKILLS).map((k) => [k, +(f[`sk_${k}`].value || 3)]));
    return { name: f.name.value, gh: f.gh.value.trim().replace(/^@/, ""), nv1: f.nv1.value, nv2: f.nv2.value,
      approach: f.approach.value, hours: f.hours.value, note: f.note.value.trim(), skills };
  }
  const fitScore = (skills, m) => m.skills.reduce((s, k) => s + (skills[k] || 0), 0) / m.skills.length;

  function issueOf(d) {
    const title = `[Chọn module] ${d.name} — NV1 ${d.nv1} · NV2 ${d.nv2}`;
    const body = [
      `**Thành viên:** ${d.name} (@${d.gh})`,
      `**Nguyện vọng 1:** ${d.nv1} — ${MOD[d.nv1]?.name ?? ""}`,
      `**Nguyện vọng 2:** ${d.nv2} — ${MOD[d.nv2]?.name ?? ""}`,
      `**Hướng đi muốn theo (NV1):** ${d.approach || "—"}`,
      `**Thời gian/ngày:** ${d.hours}`,
      "", "| Kỹ năng | Tự chấm |", "|---|---|",
      ...Object.entries(D.SKILLS).map(([k, l]) => `| ${l} | ${d.skills[k]}/5 |`),
      "", `**Ghi chú:** ${d.note || "—"}`, "",
      `<!-- t55:${JSON.stringify(d)} -->`,
    ].join("\n");
    return { title, body };
  }

  function updateForm() {
    const d = formData();
    const m = MOD[d.nv1];
    const cur = f.approach.value;
    f.approach.innerHTML = m ? m.approaches.map((a) => `<option ${a.name === cur ? "selected" : ""}>${esc(a.name)}</option>`).join("") : `<option value="">(chọn NV1 trước)</option>`;
    const ranked = CHOOSABLE.map((m) => [m, fitScore(d.skills, m)]).sort((a, b) => b[1] - a[1]);
    $("#fitHint").innerHTML = ranked.map(([m, s]) => `<div class="fit"><span style="width:230px"><b style="color:${m.color}">${m.id}</b> ${esc(m.role.split("/")[0].trim())}</span>
      <div class="bar"><i style="width:${s * 20}%;background:${m.color}"></i></div><span>${s.toFixed(1)}</span></div>`).join("");
    if (d.name && d.nv1 && d.nv2) $("#issuePreview").textContent = (({ title, body }) => `# ${title}\n\n${body}`)(issueOf(formData()));
    else $("#issuePreview").textContent = "(điền tên, NV1, NV2 để xem trước)";
  }
  f.addEventListener("input", updateForm);
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = formData();
    if (d.nv1 === d.nv2) return alert("NV1 và NV2 phải khác nhau.");
    const { title, body } = issueOf(d);
    window.open(newIssueURL(title, body), "_blank");
  });
  updateForm();

  // ---------- plan ----------
  const today = todayISO();
  $("#milestones").innerHTML = `<tr><th>Ngày</th><th>Mốc</th><th>Ai</th></tr>` + D.MILESTONES.map((x) =>
    `<tr class="${x.date === today ? "today" : x.date < today ? "past" : ""}"><td><b>${wd(x.date)} ${fmtDate(x.date)}</b></td><td>${esc(x.what)}</td><td>${esc(x.who)}</td></tr>`).join("");

  function taskIssue(m, t) {
    const title = `[${t.id}] ${t.title}`;
    const body = [`**Module:** ${m.id} — ${m.name} (${m.role})`, `**Hạn:** ${fmtDate(t.due)}/2026`, `**Người phụ trách:** @`, "",
      "### Definition of Done", ...t.dod.map((x) => `- [ ] ${x}`), "",
      "### Bằng chứng khi xong", "- PR: #", "- Lệnh chạy lại:", "- Ảnh / số liệu:"].join("\n");
    return newIssueURL(title, body);
  }
  $("#taskPlan").innerHTML = D.MODULES.map((m) => `<div class="card" style="margin-bottom:12px;border-left:5px solid ${m.color}">
    <h3><span style="color:${m.color}">${m.id}</span> · ${esc(m.role)}</h3>
    <table class="tbl"><tr><th>Task</th><th>Hạn</th><th></th></tr>${m.tasks.map((t) =>
      `<tr><td><b>${t.id}</b> ${esc(t.title)}</td><td>${wd(t.due)} ${fmtDate(t.due)}</td><td><a class="btn sm" target="_blank" href="${taskIssue(m, t)}">Tạo issue</a></td></tr>`).join("")}</table></div>`).join("");

  // ---------- GitHub data ----------
  let ghCache = null;
  async function gh(path) {
    const key = "t55:" + path;
    const hit = JSON.parse(sessionStorage.getItem(key) || "null");
    if (hit && Date.now() - hit.t < 5 * 60e3) return hit.v;
    const r = await fetch(`https://api.github.com/repos/${D.REPO}${path}`, { headers: { Accept: "application/vnd.github+json" } });
    if (!r.ok) throw new Error(r.status === 403 ? "GitHub giới hạn lượt gọi (60/giờ). Thử lại sau ít phút." : `GitHub trả lỗi ${r.status}`);
    const v = await r.json();
    sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), v }));
    return v;
  }
  async function loadGitHub(force) {
    if (force) { Object.keys(sessionStorage).filter((k) => k.startsWith("t55:")).forEach((k) => sessionStorage.removeItem(k)); ghCache = null; }
    if (ghCache) return render(ghCache);
    try {
      const [issues, pulls, commits] = await Promise.all([
        gh("/issues?state=all&per_page=100"), gh("/pulls?state=all&per_page=8"), gh("/commits?per_page=8")]);
      ghCache = { issues: issues.filter((i) => !i.pull_request), pulls, commits };
      render(ghCache);
    } catch (e) {
      // Repo đội để private (hoặc hết lượt gọi API): vẫn hiện tiến độ lead ghi trong data.js
      render({ issues: [], pulls: [], commits: [] });
      const why = /404/.test(e.message)
        ? `Repo <b>${esc(D.REPO)}</b> đang để private nên trang công khai không đọc được issue/PR. Bên dưới là tiến độ lead cập nhật trong trang; issue, PR và phiếu chọn module xem trực tiếp trên GitHub (cần đăng nhập, là thành viên repo).`
        : esc(e.message);
      const note = `<p class="callout small">${why} <a target="_blank" href="https://github.com/${esc(D.REPO)}/issues">Mở issue ↗</a></p>`;
      $("#progressBox").insertAdjacentHTML("afterbegin", note);
      $("#resultsBox").innerHTML = note;
      ["#prBox", "#commitBox"].forEach((s) => ($(s).innerHTML = `<span class="muted small">Không đọc được (repo private).</span> <a target="_blank" href="https://github.com/${esc(D.REPO)}/pulls">Mở trên GitHub ↗</a>`));
    }
  }
  $$("[data-refresh]").forEach((b) => b.addEventListener("click", () => loadGitHub(true)));

  function parseChoices(issues) {
    const latest = {};
    issues.filter((i) => i.title.startsWith("[Chọn module]")).sort((a, b) => a.created_at.localeCompare(b.created_at)).forEach((i) => {
      const m = (i.body || "").match(/<!-- t55:(\{.*\}) -->/);
      if (!m) return;
      try { const d = JSON.parse(m[1]); if (D.MEMBERS.includes(d.name)) latest[d.name] = { ...d, url: i.html_url, author: i.user?.login, at: i.created_at }; } catch {}
    });
    return latest;
  }

  function bestAssignment(choices) {
    const people = Object.values(choices).filter((p) => p.name !== D.LEAD);
    if (!people.length) return null;
    const score = (p, m) => (p.nv1 === m.id ? 6 : p.nv2 === m.id ? 3 : 0) + fitScore(p.skills, m);
    let best = { s: -1, a: null };
    const mods = CHOOSABLE;
    const rec = (i, used, acc, s) => {
      if (i === people.length) { if (s > best.s) best = { s, a: [...acc] }; return; }
      mods.forEach((m, j) => { if (!used[j]) { used[j] = 1; acc.push([people[i], m, score(people[i], m)]); rec(i + 1, used, acc, s + score(people[i], m)); acc.pop(); used[j] = 0; } });
    };
    rec(0, [], [], 0);
    return best;
  }

  function render({ issues, pulls, commits }) {
    // results
    const ch = parseChoices(issues);
    const rows = D.MEMBERS.map((n) => {
      const c = ch[n];
      if (n === D.LEAD) { const lm = D.MODULES.find((m) => m.fixed); return `<tr><td><b>${esc(n)}</b></td><td><span class="pill" style="background:${lm.color}">${lm.id}</span></td><td colspan="4" class="muted">Lead: nhận cố định ${lm.id} (${esc(lm.role)}), không cần gửi phiếu chọn</td></tr>`; }
      if (!c) return `<tr><td>${esc(n)}</td><td colspan="5" class="muted">chưa gửi</td></tr>`;
      return `<tr><td><b>${esc(n)}</b><br><span class="small muted">@${esc(c.gh)}</span></td>
        <td><span class="pill" style="background:${MOD[c.nv1]?.color}">${esc(c.nv1)}</span></td>
        <td><span class="pill" style="background:${MOD[c.nv2]?.color}">${esc(c.nv2)}</span></td>
        <td class="small">${esc(c.approach)}</td><td class="small">${esc(c.hours)}</td>
        <td class="small">${esc(c.note)}<br><a href="${esc(c.url)}" target="_blank">issue ↗</a></td></tr>`;
    }).join("");
    const count = CHOOSABLE.map((m) => {
      const a = Object.values(ch).filter((c) => c.nv1 === m.id).length, b = Object.values(ch).filter((c) => c.nv2 === m.id).length;
      return `<span class="badge" style="border:1px solid ${m.color}"><b style="color:${m.color}">${m.id}</b> NV1: ${a} · NV2: ${b}</span>`;
    }).join(" ");
    $("#resultsBox").innerHTML = `<p>${CHOOSERS.filter((n) => ch[n]).length}/${CHOOSERS.length} người đã gửi. ${count}</p>
      <table class="tbl"><tr><th>Thành viên</th><th>NV1</th><th>NV2</th><th>Hướng đi</th><th>Giờ/ngày</th><th>Ghi chú</th></tr>${rows}</table>`;
    const best = bestAssignment(ch);
    $("#assignBox").innerHTML = best ? `<table class="tbl"><tr><th>Thành viên</th><th>Module đề xuất</th><th>Khớp</th><th>Điểm</th></tr>${best.a.map(([p, m, s]) =>
      `<tr><td>${esc(p.name)}</td><td><b style="color:${m.color}">${m.id}</b> · ${esc(m.role)}</td>
       <td>${p.nv1 === m.id ? "✅ NV1" : p.nv2 === m.id ? "🟡 NV2" : "⚠️ ngoài nguyện vọng"}</td><td>${s.toFixed(1)}</td></tr>`).join("")}</table>
       ${best.a.length < CHOOSABLE.length ? `<p class="muted small">Còn module chưa có người, chờ đủ ${CHOOSERS.length} người gửi.</p>` : ""}` : "Chưa có ai gửi.";

    // progress
    const taskIssues = issues.filter((i) => /^\[(M[1-5]|L)(\.\d+)?\]/.test(i.title));
    const ST = { done: "✅ xong", doing: "🟡 đang làm", todo: "⬜ chưa bắt đầu" };
    const due = Object.fromEntries(D.MODULES.flatMap((m) => m.tasks.map((t) => [t.id, t.due])));
    const today = todayISO();
    $("#progressBox").innerHTML = D.MODULES.map((m) => {
      const its = taskIssues.filter((i) => i.title.startsWith(`[${m.id}`));
      let done = 0, total = 0;
      its.forEach((i) => {
        const all = ((i.body || "").match(/- \[[ xX]\]/g) || []).length, ck = ((i.body || "").match(/- \[[xX]\]/g) || []).length;
        const n = Math.max(all, 1); total += n; done += i.state === "closed" ? n : ck;
      });
      const missing = m.tasks.filter((t) => !its.some((i) => i.title.startsWith(`[${t.id}]`)));
      total += missing.length; done += missing.reduce((s, t) => s + (t.status === "done" ? 1 : t.status === "doing" ? 0.5 : 0), 0);
      const pct = total ? Math.round((100 * done) / total) : 0;
      const owners = [...new Set(its.flatMap((i) => (i.assignees || []).map((a) => a.login)))];
      return `<div class="card" style="margin-bottom:12px;border-left:5px solid ${m.color}">
        <div class="mod-head"><h3><span style="color:${m.color}">${m.id}</span> · ${esc(m.role)}</h3><span class="small muted">${owners.length ? owners.map((o) => "@" + esc(o)).join(", ") : "chưa assign"}</span></div>
        <div class="bar"><i style="width:${pct}%;background:${m.color}"></i></div><div class="small muted">${pct}% (theo DoD đã tick, issue đã đóng, và trạng thái lead ghi cho task chưa có issue)</div>
        <table class="tbl small">${its.map((i) => {
          const tid = (i.title.match(/^\[((?:M\d|L)(?:\.\d+)?)\]/) || [])[1];
          const late = i.state === "open" && due[tid] && due[tid] < today;
          return `<tr><td><a href="${esc(i.html_url)}" target="_blank">#${i.number}</a> ${esc(i.title)}</td>
            <td class="${i.state === "closed" ? "st-closed" : late ? "st-late" : "st-open"}">${i.state === "closed" ? "✅ xong" : late ? "⛔ trễ hạn" : "🟡 đang làm"}</td>
            <td>${due[tid] ? fmtDate(due[tid]) : ""}</td></tr>`;
        }).join("")}${missing.map((t) => t.status ? `<tr><td>${t.id} ${esc(t.title)}${t.note ? `<div class="small muted">${esc(t.note)}</div>` : ""}</td><td class="${t.status === "done" ? "st-closed" : "st-open"}">${ST[t.status]}</td><td>${fmtDate(t.due)}</td></tr>` : `<tr><td class="muted">${t.id} ${esc(t.title)}</td><td class="muted">⬜ chưa tạo issue</td><td>${fmtDate(t.due)}</td></tr>`).join("")}</table>${m.fixed && D.TRAIN_STATUS ? `<p class="small"><a target="_blank" href="${esc(D.TRAIN_STATUS)}">📈 Trạng thái train trên máy GPU (tự cập nhật mỗi giờ)</a></p>` : ""}</div>`;
    }).join("");

    $("#prBox").innerHTML = pulls.length ? `<table class="tbl small">${pulls.map((p) =>
      `<tr><td><a href="${esc(p.html_url)}" target="_blank">#${p.number}</a> ${esc(p.title)}</td><td>@${esc(p.user?.login)}</td><td>${p.merged_at ? "🟣 merged" : p.state === "open" ? "🟢 open" : "⚪ closed"}</td></tr>`).join("")}</table>` : `<span class="muted">Chưa có PR.</span>`;
    $("#commitBox").innerHTML = `<table class="tbl small">${commits.map((c) =>
      `<tr><td><a href="${esc(c.html_url)}" target="_blank"><code>${esc(c.sha.slice(0, 7))}</code></a> ${esc(c.commit.message.split("\n")[0])}</td><td>${esc(c.author?.login || c.commit.author?.name)}</td><td>${esc(c.commit.author.date.slice(5, 10))}</td></tr>`).join("")}</table>`;
  }

  // ---------- report generator ----------
  $("#reportSel").innerHTML = D.REPORTS.map((r) => `<option value="${r.date}">${esc(r.label)}</option>`).join("");
  const nextRep = D.REPORTS.find((r) => r.date >= today); if (nextRep) $("#reportSel").value = nextRep.date;
  $("#genReport").addEventListener("click", async () => {
    await loadGitHub();
    if (!ghCache) return;
    const date = $("#reportSel").value, label = D.REPORTS.find((r) => r.date === date).label;
    const lines = [`# ${label.replace(/·.*/, "").trim()} · ${fmtDate(date)}/2026`, "", `**Đề tài:** N1-01A — Pre-label cuboid bằng model 3D pretrained`, `**Lead:** @`, "",
      "## Tiến độ theo module", "", "| Module | Task | Hạn | Trạng thái | Bằng chứng |", "|---|---|---|---|---|"];
    D.MODULES.forEach((m) => m.tasks.forEach((t) => {
      const i = ghCache.issues.find((x) => x.title.startsWith(`[${t.id}]`));
      const st = !i ? (t.due <= date ? "⛔ chưa bắt đầu (đã tới hạn)" : "⬜ chưa bắt đầu") : i.state === "closed" ? "✅ xong" : t.due < date ? "⛔ trễ hạn" : "🟡 đang làm";
      if (t.due > date && (!i || i.state === "open") && t.due > addDays(date, 3)) return; // chỉ liệt kê việc tới hạn trong 3 ngày tới
      lines.push(`| ${m.id} | ${t.id} ${t.title} | ${fmtDate(t.due)} | ${st} | ${i ? `[#${i.number}](${i.html_url})` : "—"} |`);
    }));
    lines.push("", "## Tổng kết", "", "- Đã xong:", "- Số liệu mới (nếu có):", "", "## Vướng mắc", "", "- ", "", "## Kế hoạch đến kỳ báo cáo sau", "",
      ...D.MILESTONES.filter((x) => x.date > date && x.date <= addDays(date, 4)).map((x) => `- ${fmtDate(x.date)}: ${x.what} (${x.who})`));
    $("#reportOut").textContent = lines.join("\n");
  });
  function addDays(iso, n) { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  $("#copyReport").addEventListener("click", () => navigator.clipboard.writeText($("#reportOut").textContent).then(() => ($("#copyReport").textContent = "Đã copy ✓")));

  route();
})();
