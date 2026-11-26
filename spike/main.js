// THROWAWAY SPIKE: not product code. Tests on-device Gemini Nano vs cloud for handwriting OCR.
import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from "firebase/ai";
import katex from "katex";
import "katex/dist/katex.min.css";
import { firebaseConfig, appCheckDebugToken, cloudModel } from "./config.local.js";

const $ = (id) => document.getElementById(id);
const log = (m) => ($("log").textContent += m + "\n");
const PAGES = [10, 11, 12, 13, 14].map((n) => `/pages/IMG_92${n}.jpg`);
const MODES = ["device", "cloud"];
const PROMPT = `Transcribe every problem and handwritten answer on this page of discrete-math homework.
Reply with JSON only, shaped {"problems":[{"latex":"<LaTeX of the math>","markdown":"<same content as Markdown>","confidence":<0..1>}]}.`;
const SCHEMA = { // JSON Schema for on-device responseConstraint
  type: "object", required: ["problems"],
  properties: { problems: { type: "array", items: { type: "object", required: ["latex", "markdown", "confidence"],
    properties: { latex: { type: "string" }, markdown: { type: "string" }, confidence: { type: "number" } } } } },
};

const empty = !firebaseConfig || !Object.keys(firebaseConfig).length;
if (empty) log("firebaseConfig is empty: fill spike/config.local.js (copy config.example.js). Cloud runs and App Check are skipped; on-device may still work.");
// SDK needs some config object to construct; placeholder is enough for ONLY_ON_DEVICE.
const app = initializeApp(empty ? { apiKey: "x", projectId: "x", appId: "x" } : firebaseConfig);
if (!empty) {
  if (location.hostname === "localhost") self.FIREBASE_APPCHECK_DEBUG_TOKEN = appCheckDebugToken;
  // In debug mode the site key is never sent to reCAPTCHA; placeholder is fine.
  initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider("placeholder-site-key"), isTokenAutoRefreshEnabled: true });
}
const ai = getAI(app, { backend: new GoogleAIBackend() });
const device = getGenerativeModel(ai, { mode: InferenceMode.ONLY_ON_DEVICE, onDeviceParams: {
  createOptions: { expectedInputs: [{ type: "image" }] },
  promptOptions: { responseConstraint: SCHEMA },
} });
const cloud = getGenerativeModel(ai, { mode: InferenceMode.ONLY_IN_CLOUD, inCloudParams: {
  model: cloudModel, generationConfig: { responseMimeType: "application/json" },
} });
const models = { device, cloud };
log("On-device schema: passed as promptOptions.responseConstraint (Chrome Prompt API); GenerationConfig is ignored on-device, so the prompt also asks for JSON and output is parsed defensively.");

async function showEnv() {
  const b = navigator.userAgentData?.brands?.map((x) => `${x.brand} ${x.version}`).join(", ") || navigator.userAgent;
  let av;
  try { av = typeof LanguageModel === "undefined" ? "LanguageModel API missing" : await LanguageModel.availability({ expectedInputs: [{ type: "image" }] }); }
  catch (e) { av = "error: " + e; }
  $("info").textContent = `Chrome: ${b} | LanguageModel.availability(image): ${av}`;
}
showEnv();

$("prep").onclick = async () => {
  try { await device.initializeDeviceModel((p) => ($("prep").textContent = `Downloading ${(p * 100).toFixed(0)}%`)); log("on-device model ready"); }
  catch (e) { log("prepare error: " + e); }
  $("prep").textContent = "Prepare on-device model"; showEnv();
};

// Downscale to max 1024px long side; returns the image part and a size label.
async function toPart(url) {
  const bmp = await createImageBitmap(await (await fetch(url)).blob());
  const s = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const data = c.toDataURL("image/jpeg", 0.9).split(",")[1];
  return { part: { inlineData: { mimeType: "image/jpeg", data } }, size: `${c.width}x${c.height}, ${Math.round(data.length * 0.75 / 1024)} KB` };
}

const results = {}; // `${i}-${mode}` -> {ms, ok, total}
function renderSummary() {
  $("summary").innerHTML = "<tr><th>page</th>" + MODES.map((m) => `<th>${m}: ms / parse ok / symbol errs</th>`).join("") + "</tr>" +
    PAGES.map((p, i) => `<tr><td>${p.split("/").pop()}</td>` + MODES.map((m) => {
      const r = results[`${i}-${m}`]; const e = document.getElementById(`err-${i}-${m}`)?.value;
      return `<td>${r ? `${r.ms} / ${r.ok}/${r.total} / ${e || "-"}` : "-"}</td>`;
    }).join("") + "</tr>").join("");
}

function katexOk(tex) { try { katex.renderToString(String(tex), { throwOnError: true }); return true; } catch { return false; } }

function parse(text) { // defensive: strip code fences, fall back to first {...} span
  const t = text.replace(/```(?:json)?/g, "").trim();
  try { return JSON.parse(t); } catch { return JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); }
}
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

async function runPage(i, mode) {
  const box = $(`out-${i}-${mode}`);
  box.innerHTML = `<b>${mode}</b> running...`;
  const t0 = performance.now();
  try {
    const { part, size } = await toPart(PAGES[i]);
    const res = await models[mode].generateContent([PROMPT, part]);
    const ms = Math.round(performance.now() - t0);
    const text = res.response.text();
    const usage = res.response.usageMetadata;
    let ok = 0, total = 0, blocks = "", parsed = "JSON parse OK";
    try {
      for (const p of parse(text).problems) {
        total++; const good = katexOk(p.latex); if (good) ok++;
        blocks += `<div>${good ? "OK" : '<span class="bad">FAIL</span>'} (conf ${esc(p.confidence)})<div>${katex.renderToString(String(p.latex), { displayMode: true, throwOnError: false })}</div></div>`;
      }
    } catch (e) { parsed = `<span class="bad">JSON parse FAIL: ${esc(e)}</span>`; }
    results[`${i}-${mode}`] = { ms, ok, total };
    box.innerHTML = `<b>${mode}</b> ${ms} ms, sent ${size}, tokens: ${usage ? esc(JSON.stringify(usage)) : "n/a"}<br>${parsed}; blocks parsed ${ok}/${total}
      <br>symbol errors: <input id="err-${i}-${mode}" type="number" min="0" style="width:4em">
      ${blocks}<pre>${esc(text)}</pre>`;
    box.querySelector("input").oninput = renderSummary;
  } catch (e) {
    box.innerHTML = `<b>${mode}</b> <span class="bad">ERROR (${Math.round(performance.now() - t0)} ms): ${esc(e)}</span>`;
    log(`${mode} page ${i}: ${e}${e.customErrorData ? " " + JSON.stringify(e.customErrorData) : ""}`);
  }
  renderSummary();
}

$("pages").innerHTML = PAGES.map((p, i) => `<div class="row"><img src="${p}"><div class="out">${MODES.map((m) => `<div id="out-${i}-${m}"><b>${m}</b> not run</div>`).join("<hr>")}</div></div>`).join("");
renderSummary();
const runAll = async (mode) => { for (let i = 0; i < PAGES.length; i++) await runPage(i, mode); };
$("run-device").onclick = () => runAll("device");
$("run-cloud").onclick = () => runAll("cloud");
