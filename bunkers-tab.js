let bunkState = bunkDefaultState();
let bunkSaveTimer;

function bunkGetActiveVessel() {
  return bunkState.vessels.find(v => v.id === bunkState.activeVesselId) || bunkState.vessels[0];
}

function bunkScheduleSave() {
  clearTimeout(bunkSaveTimer);
  bunkSaveTimer = setTimeout(() => bunkSaveState(bunkState), 300);
}

function bunkReadFormToVessel(v) {
  const el = id => document.getElementById(id);
  v.vessel = el("bunk-vessel")?.value || "";
  v.port = el("bunk-port")?.value || "";
  v.portMeta = document.getElementById("bunk-port-meta")?.textContent || "";
  v.dateFrom = el("bunk-date-from")?.value || "";
  v.dateTo = el("bunk-date-to")?.value || "";
  v.qtyFo = el("bunk-qty-fo")?.value || "";
  v.qtyGo = el("bunk-qty-go")?.value || "";
  v.targetLumpsum = el("bunk-target-lumpsum")?.value || "";

  v.suppliers = [];
  document.querySelectorAll(".bunker-supplier-card").forEach(card => {
    v.suppliers.push({
      id: card.dataset.supplierId,
      name: card.querySelector(".bunker-supplier-name")?.value || "",
      foPrice: card.querySelector(".bunk-fo-price")?.value || "",
      goPrice: card.querySelector(".bunk-go-price")?.value || ""
    });
  });
}

function bunkWriteVesselToForm(v) {
  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val || "";
  };
  set("bunk-vessel", v.vessel);
  set("bunk-port", v.port);
  const meta = document.getElementById("bunk-port-meta");
  if (meta) meta.textContent = v.portMeta || "";
  set("bunk-date-from", v.dateFrom);
  set("bunk-date-to", v.dateTo);
  set("bunk-qty-fo", v.qtyFo);
  set("bunk-qty-go", v.qtyGo);
  set("bunk-target-lumpsum", v.targetLumpsum);

  const container = document.getElementById("bunk-suppliers-container");
  container.innerHTML = "";
  (v.suppliers || []).forEach(s => bunkRenderSupplierCard(s));
  bunkInitNumFmt();
  bunkRecalcAll();
}

function bunkRenderTabs() {
  const tabs = document.getElementById("bunk-vessel-tabs");
  tabs.innerHTML = "";

  bunkState.vessels.forEach(v => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "bunker-vessel-tab";
    tab.role = "tab";
    tab.setAttribute("aria-selected", v.id === bunkState.activeVesselId && bunkState.view === "vessel" ? "true" : "false");
    const label = v.vessel.trim() || "Vessel " + (bunkState.vessels.indexOf(v) + 1);
    tab.textContent = label;

    if (bunkState.vessels.length > 1) {
      const close = document.createElement("button");
      close.type = "button";
      close.className = "bunker-vessel-tab-close";
      close.innerHTML = "&times;";
      close.setAttribute("aria-label", "Remove vessel");
      close.addEventListener("click", e => {
        e.stopPropagation();
        bunkRemoveVessel(v.id);
      });
      tab.appendChild(close);
    }

    tab.addEventListener("click", () => {
      if (bunkState.activeVesselId !== v.id) {
        bunkReadFormToVessel(bunkGetActiveVessel());
        bunkState.activeVesselId = v.id;
        bunkState.view = "vessel";
        bunkWriteVesselToForm(bunkGetActiveVessel());
        bunkUpdateView();
        bunkRenderTabs();
        bunkScheduleSave();
      } else if (bunkState.view !== "vessel") {
        bunkState.view = "vessel";
        bunkUpdateView();
        bunkRenderTabs();
      }
    });
    tabs.appendChild(tab);
  });

  const addTab = document.createElement("button");
  addTab.type = "button";
  addTab.className = "bunker-vessel-tab bunker-vessel-tab-add";
  addTab.textContent = "+ Vessel";
  addTab.addEventListener("click", bunkAddVessel);
  tabs.appendChild(addTab);

  const summaryTab = document.createElement("button");
  summaryTab.type = "button";
  summaryTab.className = "bunker-vessel-tab";
  summaryTab.role = "tab";
  summaryTab.setAttribute("aria-selected", bunkState.view === "summary" ? "true" : "false");
  summaryTab.textContent = "Summary";
  summaryTab.addEventListener("click", () => {
    bunkReadFormToVessel(bunkGetActiveVessel());
    bunkState.view = "summary";
    bunkUpdateView();
    bunkRenderSummary();
    bunkRenderTabs();
    bunkScheduleSave();
  });
  tabs.appendChild(summaryTab);
}

function bunkUpdateView() {
  const vesselEl = document.getElementById("bunk-vessel-content");
  const summaryEl = document.getElementById("bunk-summary-content");
  if (bunkState.view === "summary") {
    vesselEl.hidden = true;
    summaryEl.hidden = false;
  } else {
    vesselEl.hidden = false;
    summaryEl.hidden = true;
  }
}

function bunkAddVessel() {
  bunkReadFormToVessel(bunkGetActiveVessel());
  const v = bunkDefaultVessel();
  bunkState.vessels.push(v);
  bunkState.activeVesselId = v.id;
  bunkState.view = "vessel";
  bunkWriteVesselToForm(v);
  bunkUpdateView();
  bunkRenderTabs();
  bunkScheduleSave();
}

function bunkRemoveVessel(id) {
  if (bunkState.vessels.length <= 1) return;
  const idx = bunkState.vessels.findIndex(v => v.id === id);
  if (idx < 0) return;
  bunkState.vessels.splice(idx, 1);
  if (bunkState.activeVesselId === id) {
    bunkState.activeVesselId = bunkState.vessels[0].id;
    bunkWriteVesselToForm(bunkGetActiveVessel());
  }
  bunkState.view = "vessel";
  bunkUpdateView();
  bunkRenderTabs();
  bunkScheduleSave();
}

function bunkRenderSupplierCard(supplier) {
  const container = document.getElementById("bunk-suppliers-container");
  const card = document.createElement("div");
  card.className = "card bunker-supplier-card";
  card.dataset.supplierId = supplier.id;

  card.innerHTML =
    '<div class="bunker-supplier-header">' +
      '<input type="text" class="bunker-supplier-name" placeholder="Supplier name" value="' + bunkEsc(supplier.name) + '">' +
      '<button class="bunker-supplier-remove" type="button" aria-label="Remove supplier">&times;</button>' +
    '</div>' +
    '<div class="bunker-supplier-grid">' +
      '<div class="field"><label>FO ($/MT)</label><input type="text" inputmode="decimal" class="num-fmt bunk-fo-price" data-decimals="2" value="' + bunkEsc(supplier.foPrice) + '"></div>' +
      '<div class="field"><label>GO ($/MT)</label><input type="text" inputmode="decimal" class="num-fmt bunk-go-price" data-decimals="2" value="' + bunkEsc(supplier.goPrice) + '"></div>' +
    '</div>' +
    '<div class="bunker-supplier-total"><span>Total</span><span class="bunker-supplier-total-val">$0</span></div>';

  card.querySelector(".bunker-supplier-remove").addEventListener("click", () => {
    card.remove();
    bunkRecalcAll();
    bunkScheduleSave();
  });

  card.querySelectorAll("input").forEach(inp => {
    inp.addEventListener("input", () => {
      bunkRecalcAll();
      bunkScheduleSave();
    });
    inp.addEventListener("change", bunkOnMetaChange);
  });

  container.appendChild(card);
}

function bunkEsc(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function bunkAddSupplier() {
  const id = "s" + Date.now();
  bunkRenderSupplierCard({ id, name: "", foPrice: "", goPrice: "" });
  bunkInitNumFmt();
  bunkRecalcAll();
  bunkScheduleSave();
}

function bunkOnMetaChange() {
  const v = bunkGetActiveVessel();
  bunkReadFormToVessel(v);
  if (v.vessel.trim()) bunkRenderTabs();
  bunkScheduleSave();
}

function bunkRecalcAll() {
  const qtyFo = bunkParseNum(document.getElementById("bunk-qty-fo")?.value);
  const qtyGo = bunkParseNum(document.getElementById("bunk-qty-go")?.value);
  const totalQty = qtyFo + qtyGo;

  const info = document.getElementById("bunk-qty-info");
  if (info) info.textContent = bunkFmtNum(totalQty, 0) + " MT total";

  document.querySelectorAll(".bunker-supplier-card").forEach(card => {
    const fo = bunkParseNum(card.querySelector(".bunk-fo-price")?.value);
    const go = bunkParseNum(card.querySelector(".bunk-go-price")?.value);
    const total = qtyFo * fo + qtyGo * go;
    const perMt = bunkCalcPerMt(total, qtyFo, qtyGo);
    const valEl = card.querySelector(".bunker-supplier-total-val");
    if (valEl) {
      valEl.innerHTML = bunkFmtMoney(total) +
        (totalQty ? ' <span class="per-mt">(' + bunkFmtNum(perMt, 2) + '/MT)</span>' : "");
    }
  });

  bunkCalcCounters();
}

function bunkCalcCounters() {
  const target = bunkParseNum(document.getElementById("bunk-target-lumpsum")?.value);
  const qtyFo = bunkParseNum(document.getElementById("bunk-qty-fo")?.value);
  const qtyGo = bunkParseNum(document.getElementById("bunk-qty-go")?.value);
  const results = document.getElementById("bunk-counter-results");
  if (!results) return;

  results.innerHTML = "";
  if (!target || (!qtyFo && !qtyGo)) {
    results.innerHTML = '<div class="bunker-counter-desc">Enter quantities and a target to see suggested prices.</div>';
    return;
  }

  document.querySelectorAll(".bunker-supplier-card").forEach(card => {
    const name = card.querySelector(".bunker-supplier-name")?.value || "Supplier";
    const fo = bunkParseNum(card.querySelector(".bunk-fo-price")?.value);
    const go = bunkParseNum(card.querySelector(".bunk-go-price")?.value);
    const current = qtyFo * fo + qtyGo * go;

    let sugFo = fo;
    let sugGo = go;
    if (current > 0) {
      const scale = target / current;
      sugFo = fo * scale;
      sugGo = go * scale;
    } else if (qtyFo + qtyGo > 0) {
      const avg = target / (qtyFo + qtyGo);
      sugFo = avg;
      sugGo = avg;
    }

    const div = document.createElement("div");
    div.className = "bunker-counter-result";
    div.innerHTML =
      '<div class="bunker-counter-result-name">' + bunkEsc(name) + '</div>' +
      '<div class="bunker-counter-result-row"><span>Suggested FO</span><strong>' + bunkFmtNum(sugFo, 2) + '/MT</strong></div>' +
      '<div class="bunker-counter-result-row"><span>Suggested GO</span><strong>' + bunkFmtNum(sugGo, 2) + '/MT</strong></div>' +
      '<div class="bunker-counter-result-row"><span>At target</span><strong>' + bunkFmtMoney(target) + '</strong></div>';
    results.appendChild(div);
  });
}

function bunkRenderSummary() {
  bunkReadFormToVessel(bunkGetActiveVessel());
  const body = document.getElementById("bunk-summary-body");
  body.innerHTML = "";

  bunkState.vessels.forEach(v => {
    const qtyFo = bunkParseNum(v.qtyFo);
    const qtyGo = bunkParseNum(v.qtyGo);
    let bestTotal = Infinity;
    let bestName = "—";

    const totals = (v.suppliers || []).map(s => ({
      name: s.name || "Unnamed",
      total: bunkSupplierTotal(s, qtyFo, qtyGo),
      fo: bunkParseNum(s.foPrice),
      go: bunkParseNum(s.goPrice)
    }));

    totals.forEach(t => {
      if (t.total > 0 && t.total < bestTotal) {
        bestTotal = t.total;
        bestName = t.name;
      }
    });

    const card = document.createElement("div");
    card.className = "card bunker-summary-card";
    const title = v.vessel.trim() || "Unnamed vessel";
    const meta = [v.port, v.dateFrom && v.dateTo ? v.dateFrom + " – " + v.dateTo : v.dateFrom || v.dateTo]
      .filter(Boolean).join(" · ");

    let tableRows = totals.map(t => {
      const isBest = t.total > 0 && t.total === bestTotal;
      return '<tr' + (isBest ? ' class="bunker-summary-best"' : '') + '>' +
        '<td>' + bunkEsc(t.name) + (isBest ? ' ★' : '') + '</td>' +
        '<td class="num">' + (t.fo ? bunkFmtNum(t.fo, 2) : "—") + '</td>' +
        '<td class="num">' + (t.go ? bunkFmtNum(t.go, 2) : "—") + '</td>' +
        '<td class="num">' + (t.total ? bunkFmtMoney(t.total) : "—") + '</td>' +
      '</tr>';
    }).join("");

    if (!tableRows) tableRows = '<tr><td colspan="4">No suppliers</td></tr>';

    card.innerHTML =
      '<h3>' + bunkEsc(title) + '</h3>' +
      (meta ? '<div class="bunker-summary-meta">' + bunkEsc(meta) + '</div>' : '') +
      '<div class="bunker-summary-meta">' + bunkFmtNum(qtyFo + qtyGo, 0) + ' MT (' +
        bunkFmtNum(qtyFo, 0) + ' FO / ' + bunkFmtNum(qtyGo, 0) + ' GO)</div>' +
      '<table class="bunker-summary-table"><thead><tr><th>Supplier</th><th>FO</th><th>GO</th><th>Total</th></tr></thead><tbody>' +
      tableRows + '</tbody></table>' +
      (bestTotal < Infinity ? '<div class="bunker-summary-meta" style="margin-top:10px;color:var(--success)">Best: ' + bunkEsc(bestName) + ' · ' + bunkFmtMoney(bestTotal) + '</div>' : '');

    body.appendChild(card);
  });
}

function bunkResetAll() {
  if (!confirm("Reset all vessels and data?")) return;
  bunkState = bunkDefaultState();
  bunkWriteVesselToForm(bunkGetActiveVessel());
  bunkUpdateView();
  bunkRenderTabs();
  bunkSaveState(bunkState);
}

async function bunkExportPDF() {
  arcShowLoading();
  try {
    const { jsPDF } = window.jspdf;
    const active = bunkGetActiveVessel();
    bunkReadFormToVessel(active);

    const el = bunkState.view === "summary"
      ? document.getElementById("bunk-summary-content")
      : document.getElementById("bunk-vessel-content");

    const canvas = await html2canvas(el, {
      scale: 2,
      backgroundColor: "#0d0f12",
      useCORS: true
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 10;
    const imgW = pageW - margin * 2;
    const imgH = (canvas.height * imgW) / canvas.width;

    let y = margin;
    let remaining = imgH;
    let srcY = 0;
    const sliceH = ((pageH - margin * 2) * canvas.width) / imgW;

    while (remaining > 0) {
      if (srcY > 0) pdf.addPage();
      const sliceCanvas = document.createElement("canvas");
      sliceCanvas.width = canvas.width;
      sliceCanvas.height = Math.min(sliceH, canvas.height - srcY);
      const ctx = sliceCanvas.getContext("2d");
      ctx.drawImage(canvas, 0, srcY, canvas.width, sliceCanvas.height, 0, 0, canvas.width, sliceCanvas.height);
      const sliceData = sliceCanvas.toDataURL("image/png");
      const sliceImgH = (sliceCanvas.height * imgW) / canvas.width;
      pdf.addImage(sliceData, "PNG", margin, y, imgW, sliceImgH);
      srcY += sliceCanvas.height;
      remaining -= sliceImgH;
    }

    const vesselName = (active.vessel || "bunker").replace(/[^\w\-]+/g, "_");
    pdf.save(vesselName + "_negotiation.pdf");
  } catch (err) {
    console.error(err);
    alert("Export failed. Try again.");
  } finally {
    arcHideLoading();
  }
}

function bunkIsNativeApp() {
  return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
}

function bunkInitInstallBanner() {
  const banner = document.getElementById("bunk-install-banner");
  if (!banner) return;

  if (bunkIsNativeApp()) {
    banner.hidden = true;
    return;
  }

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;

  if (isStandalone) {
    banner.hidden = true;
    return;
  }

  if (isIOS) {
    banner.hidden = false;
    banner.querySelector(".bunker-install-text").textContent =
      "Install: tap Share, then \"Add to Home Screen\" to use offline.";
    banner.querySelector(".bunker-install-action").hidden = true;
  } else {
    let deferredPrompt;
    window.addEventListener("beforeinstallprompt", e => {
      e.preventDefault();
      deferredPrompt = e;
      banner.hidden = false;
    });
    banner.querySelector(".bunker-install-action").addEventListener("click", async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      banner.hidden = true;
    });
  }

  banner.querySelector(".bunker-install-dismiss").addEventListener("click", () => {
    banner.hidden = true;
    try { sessionStorage.setItem("bunk-install-dismissed", "1"); } catch (_) {}
  });

  try {
    if (sessionStorage.getItem("bunk-install-dismissed")) banner.hidden = true;
  } catch (_) {}
}

function bunkInit() {
  const saved = bunkLoadState();
  if (saved && saved.vessels && saved.vessels.length) {
    bunkState = saved;
  }

  bunkWriteVesselToForm(bunkGetActiveVessel());
  bunkUpdateView();
  bunkRenderTabs();
  bunkBindPortAutocomplete("bunk-port", "bunk-port-list", "bunk-port-meta");
  bunkInitInstallBanner();

  if (!bunkIsNativeApp() && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

document.addEventListener("DOMContentLoaded", bunkInit);
