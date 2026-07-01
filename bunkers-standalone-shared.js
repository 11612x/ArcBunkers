const BUNK_STORAGE_KEY = "bunker-negotiator-v1";

function bunkParseNum(str) {
  if (str == null || str === "") return 0;
  const n = parseFloat(String(str).replace(/,/g, ""));
  return isNaN(n) ? 0 : n;
}

function bunkFmtNum(n, decimals) {
  if (n == null || isNaN(n)) return "";
  const d = decimals != null ? decimals : 0;
  return n.toLocaleString("en-US", {
    minimumFractionDigits: d,
    maximumFractionDigits: d
  });
}

function bunkFmtMoney(n) {
  return "$" + bunkFmtNum(n, 0);
}

function bunkFormatDateInput(el) {
  let v = el.value.replace(/\D/g, "");
  if (v.length > 6) v = v.slice(0, 6);
  if (v.length > 4) {
    el.value = v.slice(0, 2) + "/" + v.slice(2, 4) + "/" + v.slice(4);
  } else if (v.length > 2) {
    el.value = v.slice(0, 2) + "/" + v.slice(2);
  } else {
    el.value = v;
  }
}

function bunkInitNumFmt() {
  document.querySelectorAll(".num-fmt").forEach(el => {
    if (el.dataset.fmtBound) return;
    el.dataset.fmtBound = "1";
    el.addEventListener("blur", () => {
      const dec = parseInt(el.dataset.decimals || "0", 10);
      const n = bunkParseNum(el.value);
      if (n || el.value.trim() !== "") el.value = bunkFmtNum(n, dec);
    });
    el.addEventListener("focus", () => {
      const n = bunkParseNum(el.value);
      if (n) el.value = String(n);
    });
  });
}

function bunkBindPortAutocomplete(inputId, listId, metaId) {
  const input = document.getElementById(inputId);
  const list = document.getElementById(listId);
  const meta = document.getElementById(metaId);
  if (!input || !list) return;

  let closeTimer;

  function closeList() {
    list.classList.remove("open");
    list.innerHTML = "";
  }

  function selectPort(port) {
    input.value = port.name;
    if (meta) meta.textContent = port.country + " · " + port.locode;
    closeList();
    bunkOnMetaChange();
  }

  function renderList(results) {
    list.innerHTML = "";
    if (!results.length) {
      closeList();
      return;
    }
    results.forEach(port => {
      const item = document.createElement("div");
      item.className = "route-port-item";
      item.innerHTML = port.name + "<small>" + port.country + " · " + port.locode + "</small>";
      item.addEventListener("mousedown", e => {
        e.preventDefault();
        selectPort(port);
      });
      list.appendChild(item);
    });
    list.classList.add("open");
  }

  input.addEventListener("input", () => {
    clearTimeout(closeTimer);
    const results = searchPorts(input.value);
    renderList(results);
    if (meta && !input.value.trim()) meta.textContent = "";
  });

  input.addEventListener("blur", () => {
    closeTimer = setTimeout(closeList, 200);
  });

  input.addEventListener("focus", () => {
    const results = searchPorts(input.value);
    if (results.length) renderList(results);
  });
}

function bunkSaveState(state) {
  try {
    localStorage.setItem(BUNK_STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

function bunkLoadState() {
  try {
    const raw = localStorage.getItem(BUNK_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function bunkDefaultVessel() {
  return {
    id: "v" + Date.now(),
    vessel: "",
    port: "",
    portMeta: "",
    dateFrom: "",
    dateTo: "",
    qtyFo: "",
    qtyGo: "",
    suppliers: [
      { id: "s1", name: "Supplier 1", foPrice: "", goPrice: "" },
      { id: "s2", name: "Supplier 2", foPrice: "", goPrice: "" }
    ],
    targetLumpsum: ""
  };
}

function bunkDefaultState() {
  const v = bunkDefaultVessel();
  return {
    vessels: [v],
    activeVesselId: v.id,
    view: "vessel"
  };
}

function bunkSupplierTotal(supplier, qtyFo, qtyGo) {
  const fo = bunkParseNum(supplier.foPrice);
  const go = bunkParseNum(supplier.goPrice);
  return qtyFo * fo + qtyGo * go;
}

function bunkCalcPerMt(total, qtyFo, qtyGo) {
  const qty = qtyFo + qtyGo;
  if (!qty) return 0;
  return total / qty;
}
