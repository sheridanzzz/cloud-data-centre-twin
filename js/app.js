// The browser app's connect and loading screens. Unity (the build in unity/) draws only the 3D: it asks for a
// connection and reports its loading steps through window.twinShell (Assets/Plugins/WebGL/TwinBridge.jslib).
// Unity checks every connection again (ConnectForm.Prepare), so these checks only save a round trip.

const $ = (s) => document.querySelector(s);
const form = $("#connect");
const SAVED = "twin.connection";
const BUILD = "unity/Build/unity";

let unity = null;        // the Unity instance, once loaded
let unityWaiting = false; // Unity has asked for a connection
let pending = null;      // the connection to send when it does
let attempt = null;      // the connection being tried: { cfg, engineStep }
let lastSteps = [];

// ---- Unity ----

window.twinShell = { report: (json) => onReport(JSON.parse(json)) };

function onReport(m) {
  if (m.type === "waiting") { unityWaiting = true; flush(); }
  else if (m.type === "invalid") showForm(m.error);
  else if (m.type === "steps") renderSteps(m);
  else if (m.type === "running") reveal();
  else if (m.type === "change") { document.body.classList.remove("running"); showForm(); }
}

function send(cfg) { pending = cfg; flush(); }
function flush() {
  if (!unity || !unityWaiting || !pending) return;
  unityWaiting = false;
  unity.SendMessage("Main Camera", "WebConnect", JSON.stringify(pending));
  pending = null;
}

function loadUnity() {
  const script = document.createElement("script");
  script.src = `${BUILD}.loader.js`;
  script.onerror = () => engineFailed("The 3D build isn't here yet. Build it into site/unity (see the README), then reload this page.");
  script.onload = () => {
    createUnityInstance($("#twin"), {
      dataUrl: `${BUILD}.data.unityweb`,
      frameworkUrl: `${BUILD}.framework.js.unityweb`,
      codeUrl: `${BUILD}.wasm.unityweb`,
      streamingAssetsUrl: "unity/StreamingAssets",
      companyName: "DefaultCompany",
      productName: "Cloud Data Centre Twin",
      productVersion: "0.1",
      showBanner: (msg, type) => { if (type === "error") engineFailed(msg); },
    }, setEngine)
      .then((instance) => { unity = instance; setEngine(1); document.body.classList.add("engine-ready"); flush(); })
      .catch((err) => engineFailed(`The 3D engine couldn't start: ${err}`));
  };
  document.head.append(script);
}

function setEngine(p) {
  const pct = `${Math.round(p * 100)}%`;
  $("#enginePct").textContent = pct;
  $("#engine").style.setProperty("--p", pct);
  if (attempt?.engineStep && !$("#progressView").hidden) renderSteps({ steps: lastSteps });
}

function engineFailed(msg) {
  const el = $("#engine");
  el.classList.add("err");
  el.textContent = msg;
  if (attempt && !$("#progressView").hidden) showFailure(msg, "");
}

// ---- Screens ----

function showForm(error) {
  attempt = null;
  $("#progressView").hidden = true;
  $("#formView").hidden = false;
  const box = $(".form-error");
  box.hidden = !error;
  box.textContent = error || "";
  if (error) box.focus?.();
}

function showProgress(cloud) {
  $("#formView").hidden = true;
  $("#progressView").hidden = false;
  $("#progressTitle").textContent = `Connecting to ${cloud}`;
}

function renderSteps(m) {
  if (!attempt) return;
  lastSteps = m.steps || [];
  const rows = [];
  if (attempt.engineStep) {
    const ready = !!unity;
    rows.push({ Text: "Loading the 3D engine", Detail: ready ? "ready" : $("#enginePct").textContent, State: ready ? 1 : 0 });
  }
  rows.push(...lastSteps);
  const label = ["working", "done", "failed", "skipped"];
  $("#steps").innerHTML = rows.map((s) => `<li data-state="${s.State}"><span class="st" aria-hidden="true"></span>
    <span><span class="sr">${label[s.State]}: </span>${esc(s.Text)}<span class="detail">${s.State === 2 ? "" : esc(s.Detail || "")}</span></span></li>`).join("");
  if (m.cloud) $("#progressTitle").textContent = `${m.error ? "Couldn't connect to" : "Connecting to"} ${m.cloud}`;
  if (m.error) showFailure(m.error, m.hint);
  else $("#fail").hidden = true;
}

function showFailure(msg, hint) {
  $("#fail").hidden = false;
  $("#failMsg").textContent = msg;
  $("#failHint").textContent = hint || "";
  $("#failHint").hidden = !hint;
  $("#retry").focus({ preventScroll: true });
}

function reveal() {
  save(attempt?.cfg);
  attempt = null;
  document.body.classList.add("running");
  $("#twin").focus({ preventScroll: true });
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

// ---- The form ----

const method = () => form.elements.method.value;
function showMethod() {
  for (const el of form.querySelectorAll("[data-method]")) el.hidden = el.dataset.method !== method();
}
form.addEventListener("change", (e) => { if (e.target.name === "method") showMethod(); });

function readForm() {
  const f = form.elements, v = (k) => f[k].value.trim(), n = (k, d) => Number(f[k].value) || d;
  const appCred = method() === "appcred";
  return {
    keystoneUrl: v("keystoneUrl"), novaUrl: v("novaUrl"), region: v("region"), endpointInterface: f.endpointInterface.value,
    powerUrl: v("powerUrl"), usageUrl: v("usageUrl"), eventsUrl: v("eventsUrl"),
    username: appCred ? "" : v("username"), password: appCred ? "" : f.password.value,
    userDomain: v("userDomain") || "Default", project: v("project"), projectDomain: v("projectDomain") || "Default",
    applicationCredentialId: appCred ? v("applicationCredentialId") : "",
    applicationCredentialSecret: appCred ? f.applicationCredentialSecret.value : "",
    readOnly: f.readOnly.checked, confirmActions: f.confirmActions.checked, playIntro: f.playIntro.checked,
    allowInsecureHttp: f.allowInsecureHttp.checked,
    cpuAllocationRatio: n("cpuAllocationRatio", 16), ramAllocationRatio: n("ramAllocationRatio", 1.5),
    hostsPerRack: Math.max(1, Math.round(n("hostsPerRack", 10))), hotInletC: n("hotInletC", 27),
  };
}

function fillForm(c) {
  const f = form.elements;
  for (const [k, val] of Object.entries(c)) {
    const el = f[k];
    if (!el || el instanceof RadioNodeList) continue;
    if (el.type === "checkbox") el.checked = !!val;
    else if (val !== undefined && val !== null) el.value = val;
  }
  if (c.applicationCredentialId) f.method.value = "appcred";
  else if (c.username) f.method.value = "password";
  showMethod();
}

// The first empty required field that's showing, as a message, or null.
function missing() {
  for (const el of form.querySelectorAll("input[required]")) {
    el.removeAttribute("aria-invalid");
    if (el.closest("[hidden]")) continue;
    if (!el.value.trim()) { el.setAttribute("aria-invalid", "true"); el.focus(); return `Enter the ${el.closest("label").querySelector("span").textContent.toLowerCase()}.`; }
  }
  return null;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const problem = missing();
  if (problem) { showForm(problem); return; }
  const cfg = readForm();
  attempt = { cfg, engineStep: !unity };
  lastSteps = [];
  let host = cfg.keystoneUrl;
  try { host = new URL(cfg.keystoneUrl).host; } catch {}
  showProgress(host);
  renderSteps({ steps: [] });
  send(cfg);
});

$("#retry").addEventListener("click", () => {
  if (!attempt) return;
  $("#fail").hidden = true;
  attempt.engineStep = attempt.engineStep && !unity;
  renderSteps({ steps: [] });
  send(attempt.cfg);
});
$("#back").addEventListener("click", () => showForm());
document.addEventListener("keydown", (e) => {
  if ($("#fail").hidden || $("#progressView").hidden) return;
  if (e.key === "Escape") showForm();
  else if (e.key === "Enter" && e.target.tagName !== "BUTTON") $("#retry").click();
});

// Remembered connection: everything but the secret, unless Remember was ticked.
// ponytail: the remembered secret is plain text in this browser's storage, as a saved password is in most CLI tools
function save(cfg) {
  if (!cfg) return;
  const remember = form.elements.remember.checked;
  const copy = { ...cfg, remember };
  if (!remember) { copy.password = ""; copy.applicationCredentialSecret = ""; }
  try { localStorage.setItem(SAVED, JSON.stringify(copy)); } catch {}
}
try { const saved = JSON.parse(localStorage.getItem(SAVED)); if (saved) fillForm(saved); } catch {}

// ---- openrc files ----

function applyOpenRc(text) {
  const env = {};
  for (const m of text.matchAll(/^[ \t]*(?:export[ \t]+)?(OS_[A-Z_]+)=(.*?)[ \t]*\r?$/gm)) {
    const v = m[2].replace(/^["']+|["']+$/g, "");
    if (!v.includes("$")) env[m[1]] = v;   // OS_PASSWORD=$OS_PASSWORD_INPUT: the script asks for it when run
  }
  const get = (...keys) => keys.map((k) => env[k]).find((v) => v !== undefined);
  const domain = (k) => (env[k] === undefined ? undefined : env[k] === "default" ? "Default" : env[k]);
  const c = {
    keystoneUrl: get("OS_AUTH_URL"), username: get("OS_USERNAME"), password: get("OS_PASSWORD"),
    userDomain: get("OS_USER_DOMAIN_NAME") ?? domain("OS_USER_DOMAIN_ID"),
    project: get("OS_PROJECT_NAME", "OS_TENANT_NAME"),
    projectDomain: get("OS_PROJECT_DOMAIN_NAME") ?? domain("OS_PROJECT_DOMAIN_ID"),
    region: get("OS_REGION_NAME"), endpointInterface: get("OS_INTERFACE", "OS_ENDPOINT_TYPE")?.replace("URL", ""),
    applicationCredentialId: get("OS_APPLICATION_CREDENTIAL_ID"), applicationCredentialSecret: get("OS_APPLICATION_CREDENTIAL_SECRET"),
  };
  const found = Object.keys(env).length;
  if (!found) { note("That file has no OS_ settings. Download the openrc file from Horizon's API Access page."); return; }
  fillForm(Object.fromEntries(Object.entries(c).filter(([, v]) => v !== undefined)));
  const needsPassword = method() === "password" && !env.OS_PASSWORD;
  note(`Filled in ${found} values from the openrc file.${needsPassword ? " Enter the password: the file asks for it when it runs." : ""}`);
  if (needsPassword) form.elements.password.focus();
}

function note(text) { const el = $("#note"); el.hidden = !text; el.textContent = text || ""; }

const drop = $("#drop");
$("#openrc").addEventListener("change", async (e) => { const file = e.target.files[0]; if (file) applyOpenRc(await file.text()); e.target.value = ""; });
drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
drop.addEventListener("dragleave", () => drop.classList.remove("over"));
drop.addEventListener("drop", async (e) => {
  e.preventDefault();
  drop.classList.remove("over");
  const file = e.dataTransfer.files[0];
  if (file) applyOpenRc(await file.text());
});

// ---- The demo cloud ----

async function useDemo() {
  try {
    const res = await fetch("unity/StreamingAssets/openstack.example.json");
    if (!res.ok) throw new Error(res.status);
    fillForm(await res.json());
    form.elements.method.value = "password";
    showMethod();
    note("");
    $("#note").hidden = false;
    $("#note").innerHTML = "The demo cloud runs on this computer. Start it first: <code>python3 tools/fake_openstack.py</code>";
  } catch {
    note("The demo settings come with the 3D build. Build it into site/unity first.");
  }
}
$("#demo").addEventListener("click", useDemo);

showMethod();
if (location.hash === "#demo") useDemo();
loadUnity();
