// The landing page: a small working model of the twin's rack, the replayed loading steps, and scroll reveals.
// Watts use the model the twin fitted to the demo cloud's power feed: 93 W per server that's on, plus 5.9 W per vCPU.

const CAP = 32, IDLE = 93, PER_VCPU = 5.9;
const FLAVOR = { 1: ["m1.small", 2], 2: ["m1.medium", 4], 4: ["m1.large", 8], 8: ["m1.xlarge", 16] };
const START = [
  ["compute1", [["teaching-web-32", 8, "teaching"], ["research-db-07", 4, "research"], ["students-cf-15", 2, "students"], ["admin-ldap-01", 2, "admin"]]],
  ["compute2", [["research-gpu-04", 8, "research"], ["research-hpc-11", 8, "research"], ["build-ci-03", 4, "build"], ["students-cf-22", 2, "students"]]],
  ["compute3", [["teaching-lms-02", 8, "teaching"], ["students-jh-09", 4, "students"], ["build-ci-08", 4, "build"], ["admin-mon-02", 2, "admin"], ["students-cf-31", 1, "students"]]],
  ["compute4", [["research-ml-19", 8, "research"], ["teaching-web-33", 4, "teaching"], ["students-cf-40", 2, "students"]]],
  ["compute5", [["build-runner-12", 4, "build"], ["students-jh-14", 2, "students"], ["admin-dns-02", 1, "admin"]]],
  ["compute6", [["research-etl-05", 4, "research"], ["teaching-quiz-06", 2, "teaching"]]],
];
const HINT = "Drag a VM onto another server, or choose one and then a server.";
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
const fmt = (w) => `${Math.round(w).toLocaleString("en")} W`;
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const root = document.querySelector("[data-rack]");
if (root) rack(root);

function rack(root) {
  const serversEl = root.querySelector(".servers");
  const log = root.querySelector(".demo-log");
  const confirmEl = root.querySelector(".confirm");
  const tip = root.querySelector(".tip");
  const powerOut = root.querySelector("[data-power]");
  const onOut = root.querySelector("[data-on]");
  const planBtn = root.querySelector("[data-plan]");
  let hosts, selected, plan, busy = false, shownW = null;

  const used = (h) => h.vms.reduce((a, v) => a + v.vcpu, 0);
  const watts = (list = hosts) => list.reduce((a, h) => a + (h.on ? IDLE + PER_VCPU * used(h) : 0), 0);
  const hostOf = (vm) => hosts.find((h) => h.vms.includes(vm));
  const host = (name) => hosts.find((h) => h.name === name);
  const vmNamed = (name) => hosts.flatMap((h) => h.vms).find((v) => v.name === name);
  const say = (text) => { log.textContent = text; };

  function reset() {
    hosts = START.map(([name, vms]) => ({ name, on: true, vms: vms.map(([n, vcpu, project]) => ({ name: n, vcpu, project })) }));
    selected = plan = null;
    busy = false;
    hideConfirm();
    render();
    say(HINT);
  }

  function render() {
    const before = new Map([...serversEl.querySelectorAll(".vm")].map((el) => [el.dataset.vm, el.getBoundingClientRect()]));
    const target = plan && new Map(plan.moves.map((m) => [m.vm, m.to]));
    serversEl.innerHTML = hosts.map((h) => {
      const u = used(h), free = CAP - u, pick = selected && h.on && !h.vms.includes(selected);
      return `<div class="server${h.on ? "" : " off"}${h.on && u / CAP > 0.85 ? " full" : ""}${selected ? " pickable" : ""}" data-host="${h.name}"
        ${pick ? `tabindex="0" role="button" aria-label="Move ${selected.name} to ${h.name}, ${free} vCPU free"` : ""}>
        <div class="bezel"><i class="led"></i><span class="host-name">${h.name}</span><span class="host-cap">${h.on ? `${u}/${CAP} vCPU` : "powered off"}</span></div>
        <div class="board">${h.vms.map((v) => {
          const to = target?.get(v);
          return `<button class="vm${v === selected ? " selected" : ""}${to ? " moving" : ""}" type="button" data-vm="${v.name}"
            style="--w:${v.vcpu};--c:var(--p-${v.project})"${to ? ` data-to="→${to.name.replace("compute", "")}"` : ""}
            aria-label="${v.name}, ${v.vcpu} vCPU, project ${v.project}, on ${h.name}"${v === selected ? ' aria-pressed="true"' : ""}>${v.name}</button>`;
        }).join("")}</div></div>`;
    }).join("");
    if (!reduce) {
      for (const el of serversEl.querySelectorAll(".vm")) {
        const a = before.get(el.dataset.vm);
        if (!a) continue;
        const b = el.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
        if (dx || dy) el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { duration: 560, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
      }
    }
    const w = watts();
    onOut.textContent = `${hosts.filter((h) => h.on).length} of ${hosts.length} on`;
    tween(powerOut, shownW ?? w, w);
    shownW = w;
  }

  function tween(el, from, to) {
    const token = (el.token = Symbol());
    if (reduce || from === to) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const step = (t) => {
      if (el.token !== token) return;
      const k = Math.min(1, (t - t0) / 700), e = 1 - (1 - k) ** 4;
      el.textContent = fmt(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // Why a VM can't go to a server, or null.
  function problem(vm, h) {
    if (!h.on) return `${h.name} is powered off.`;
    const free = CAP - used(h);
    if (!h.vms.includes(vm) && free < vm.vcpu) return `${h.name} has ${free} vCPU free; ${vm.name} needs ${vm.vcpu}.`;
    return null;
  }

  function ask(html, yesLabel, onYes, noLabel = "Cancel") {
    confirmEl.innerHTML = `<p>${html}</p><button class="btn btn-primary" type="button" data-yes>${yesLabel}</button><button class="btn btn-ghost" type="button" data-no>${noLabel}</button>`;
    confirmEl.hidden = false;
    const done = (yes) => { hideConfirm(); yes ? onYes() : (plan && ((plan = null), render()), say(HINT)); };
    confirmEl.querySelector("[data-yes]").onclick = () => done(true);
    confirmEl.querySelector("[data-no]").onclick = () => done(false);
    confirmEl.onkeydown = (e) => { if (e.key === "Escape") done(false); };
    confirmEl.querySelector("[data-yes]").focus({ preventScroll: true });
  }
  function hideConfirm() { confirmEl.hidden = true; confirmEl.innerHTML = ""; }

  function nope(h) {
    const el = serversEl.querySelector(`[data-host="${h.name}"]`);
    el?.classList.remove("nope");
    void el?.offsetWidth;
    el?.classList.add("nope");
  }

  function select(vm) {
    if (busy) return;
    hideConfirm();
    if (plan) plan = null;
    selected = selected === vm ? null : vm;
    render();
    say(selected ? `Moving ${vm.name}. Choose the server it should go to.` : HINT);
    if (selected) serversEl.querySelector(`[data-vm="${vm.name}"]`)?.focus({ preventScroll: true });
  }

  function propose(vm, h) {
    const from = hostOf(vm);
    selected = null;
    if (h === from) { render(); say(HINT); return; }
    const p = problem(vm, h);
    if (p) { render(); nope(h); say(p); return; }
    render();
    say("");
    ask(`Live-migrate <strong>${esc(vm.name)}</strong> from ${from.name} to ${h.name}?`, "Migrate", () => {
      from.vms.splice(from.vms.indexOf(vm), 1);
      h.vms.push(vm);
      render();
      say(`Moved ${vm.name} from ${from.name} to ${h.name}.` + (from.vms.length ? "" : ` ${from.name} is empty now: plan a consolidation to power it off.`));
    });
  }

  // Consolidation as the twin does it: try to empty the least-loaded servers into the fullest ones that have room.
  function makePlan() {
    const at = new Map(hosts.flatMap((h) => h.vms.map((v) => [v, h])));
    const load = (m, h) => { let n = 0; for (const [v, x] of m) if (x === h) n += v.vcpu; return n; };
    const on = hosts.filter((h) => h.on), off = [];
    for (const src of [...on].sort((a, b) => load(at, a) - load(at, b))) {
      const trial = new Map(at);
      const targets = on.filter((h) => h !== src && !off.includes(h));
      const vms = [...at].filter(([, x]) => x === src).map(([v]) => v).sort((a, b) => b.vcpu - a.vcpu);
      let ok = true;
      for (const vm of vms) {
        const fit = targets.filter((t) => CAP - load(trial, t) >= vm.vcpu).sort((a, b) => load(trial, b) - load(trial, a))[0];
        if (!fit) { ok = false; break; }
        trial.set(vm, fit);
      }
      if (ok) { for (const [v, x] of trial) at.set(v, x); off.push(src); }
    }
    const moves = [...at].filter(([v, x]) => hostOf(v) !== x).map(([vm, to]) => ({ vm, to }));
    const after = on.filter((h) => !off.includes(h)).reduce((a, h) => a + IDLE + PER_VCPU * load(at, h), 0);
    return { moves, off, after };
  }

  planBtn.addEventListener("click", () => {
    if (busy) return;
    selected = null;
    hideConfirm();
    const p = makePlan();
    if (!p.off.length) { plan = null; render(); say("Nothing to consolidate: every server that's on is needed."); return; }
    plan = p;
    render();
    say("");
    const before = watts();
    ask(`${p.moves.length} move${p.moves.length === 1 ? "" : "s"} empty ${p.off.map((h) => h.name).join(", ")}. Cluster power <strong>${fmt(before)} → ${fmt(p.after)}</strong>.`,
      "Apply plan", () => apply(p, before), "Discard");
  });

  async function apply(p, before) {
    busy = true;
    planBtn.disabled = true;
    for (const { vm, to } of p.moves) {
      const from = hostOf(vm);
      from.vms.splice(from.vms.indexOf(vm), 1);
      to.vms.push(vm);
      p.moves = p.moves.filter((m) => m.vm !== vm);
      render();
      say(`Moving ${vm.name} to ${to.name}…`);
      await sleep(320);
    }
    for (const h of p.off) { h.on = false; render(); await sleep(260); }
    plan = null;
    busy = false;
    planBtn.disabled = false;
    render();
    say(`Done. ${p.off.length} servers powered off, saving ${fmt(before - watts())}.`);
  }

  root.querySelector("[data-reset]").addEventListener("click", reset);

  // Dragging: a copy of the VM follows the pointer; the server under it shows whether it fits.
  serversEl.addEventListener("pointerdown", (e) => {
    const el = e.target.closest(".vm");
    if (!el || busy || e.button > 0) return;
    e.preventDefault();
    const vm = vmNamed(el.dataset.vm), r = el.getBoundingClientRect();
    const ox = e.clientX - r.left, oy = e.clientY - r.top, sx = e.clientX, sy = e.clientY;
    let ghost = null, over = null;
    el.setPointerCapture(e.pointerId);
    const move = (ev) => {
      if (!ghost) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
        ghost = el.cloneNode(true);
        ghost.className = "vm ghost";
        ghost.removeAttribute("data-to");
        Object.assign(ghost.style, { width: `${r.width}px`, height: `${r.height}px` });
        document.body.append(ghost);
        el.classList.add("lifted");
        hideTip();
        hideConfirm();
      }
      ghost.style.transform = `translate(${ev.clientX - ox}px, ${ev.clientY - oy}px) rotate(-2deg)`;
      const s = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(".server");
      if (s !== over) {
        over?.classList.remove("ok", "bad");
        over = s;
        const h = s && host(s.dataset.host);
        if (h && !h.vms.includes(vm)) s.classList.add(problem(vm, h) ? "bad" : "ok");
      }
    };
    const end = (ev) => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", end);
      el.removeEventListener("pointercancel", end);
      over?.classList.remove("ok", "bad");
      if (!ghost) { if (ev.type === "pointerup") select(vm); return; }
      ghost.remove();
      el.classList.remove("lifted");
      if (ev.type === "pointerup" && over) propose(vm, host(over.dataset.host));
      else say(HINT);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  });

  // Keyboard and plain clicks: choose a VM, then a server.
  serversEl.addEventListener("click", (e) => {
    const el = e.target.closest(".vm");
    if (el) { if (e.detail === 0) select(vmNamed(el.dataset.vm)); return; }
    const s = e.target.closest(".server");
    if (s && selected && !busy) propose(selected, host(s.dataset.host));
  });
  serversEl.addEventListener("keydown", (e) => {
    const s = e.target.closest?.(".server[role=button]");
    if (s && e.target === s && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); propose(selected, host(s.dataset.host)); }
    if (e.key === "Escape" && selected) { selected = null; render(); say(HINT); }
  });

  // Tooltip with the VM's details
  function showTip(el) {
    const vm = vmNamed(el.dataset.vm);
    if (!vm || el.classList.contains("lifted")) return;
    const [flavor, ram] = FLAVOR[vm.vcpu];
    tip.textContent = `${vm.name}\n${flavor} · ${vm.vcpu} vCPU, ${ram} GB RAM\nproject ${vm.project} · on ${hostOf(vm).name}`;
    const r = el.getBoundingClientRect();
    tip.style.transform = `translate(${Math.min(r.left, innerWidth - 290)}px, ${r.top - 70}px)`;
    tip.classList.add("show");
  }
  function hideTip() { tip.classList.remove("show"); }
  serversEl.addEventListener("pointerover", (e) => { const el = e.target.closest(".vm"); if (el && e.pointerType === "mouse") showTip(el); });
  serversEl.addEventListener("pointerout", (e) => { if (e.target.closest(".vm")) hideTip(); });
  serversEl.addEventListener("focusin", (e) => { const el = e.target.closest(".vm"); if (el) showTip(el); });
  serversEl.addEventListener("focusout", hideTip);
  addEventListener("scroll", hideTip, { passive: true });

  reset();
}

// The loading steps, replayed the way the app shows them.
const steps = document.querySelector("[data-replay]");
if (steps && !reduce) {
  let run = 0;
  const replay = async () => {
    const id = ++run, items = [...steps.children];
    items.forEach((li) => (li.dataset.state = "wait"));
    for (const li of items) {
      if (id !== run) return;
      li.dataset.state = "work";
      await sleep(240 + Math.random() * 480);
      if (id !== run) return;
      li.dataset.state = "done";
    }
  };
  steps.querySelectorAll("li").forEach((li) => (li.dataset.state = "wait"));
  new IntersectionObserver((entries, io) => { if (entries[0].isIntersecting) { io.disconnect(); replay(); } }, { threshold: 0.5 }).observe(steps);
  document.querySelector("[data-replay-again]")?.addEventListener("click", replay);
} else document.querySelector("[data-replay-again]")?.remove();

// Reveal sections as they scroll in, and give the nav an edge once the page moves.
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}, { rootMargin: "0px 0px -10% 0px" });
document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
const nav = document.querySelector(".nav");
const onScroll = () => nav.classList.toggle("scrolled", scrollY > 8);
addEventListener("scroll", onScroll, { passive: true });
onScroll();
