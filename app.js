/* ==========================================================================
   RG SALES CALCULATOR - INTERACTIVE CONTROLLER
   Pure Vanilla JavaScript with LocalStorage Persistence & SheetJS Integration
   ========================================================================== */

// 1. CONSTANTS & PRODUCTS ORDER
const PRODUCTS = [
  "2L", "1L", "500ml", "200ml", "100ml",
  "15Kg Tin", "5L Can",
  "20gm Powder", "50gm Powder", "100gm Powder",
  "20gm Bar", "50gm Bar", "100gm Bar"
];

// Packaging Box / Unit conversion factors to absolute Liters and Kilograms
const PRODUCT_CONVERSIONS = {
  "2L": { type: "liter", factor: 12 },
  "1L": { type: "liter", factor: 12 },
  "500ml": { type: "liter", factor: 12 },
  "200ml": { type: "liter", factor: 9.6 },
  "100ml": { type: "liter", factor: 10 },
  "15Kg Tin": { type: "kg", factor: 15 },
  "5L Can": { type: "liter", factor: 5 },
  "20gm Powder": { type: "kg", factor: 2 },
  "50gm Powder": { type: "kg", factor: 2.5 },
  "100gm Powder": { type: "kg", factor: 5 },
  "20gm Bar": { type: "kg", factor: 2 },
  "50gm Bar": { type: "kg", factor: 2.5 },
  "100gm Bar": { type: "kg", factor: 5 }
};

// Smart fallback location resolver for legacy files or missing values
function getPlaceFromDistributor(name, exeName) {
  const n = (name || "").toLowerCase();
  if (n.includes("aadhi")) return "KANNUR";
  if (n.includes("kalpaka")) return "THALASSERY";
  if (n.includes("liya")) return "PAYYANNUR";
  if (n.includes("pp")) return "TALIPARAMBA";
  if (n.includes("karunya")) return "IRITTY";
  if (n.includes("ss")) return "MATTANNUR";
  if (n.includes("puthuma")) return "KANNUR";
  if (n.includes("sj")) return "THALASSERY";
  if (n.includes("bharathi")) return "PAYYANNUR";
  if (n.includes("sagar")) return "TALIPARAMBA";
  
  // Fallbacks by executive zone
  const e = (exeName || "").toUpperCase();
  if (e === "RIBIN") return "KANNUR";
  if (e === "SOORAJ") return "TALIPARAMBA";
  if (e === "MANOJ") return "MATTANNUR";
  return "KANNUR";
}

// Product header patterns for dynamic Excel column mapping
const HEADER_PATTERNS = {
  "2L": ["2l"],
  "1L": ["1l"],
  "500ml": ["500ml", "500 ml"],
  "200ml": ["200ml", "200 ml"],
  "100ml": ["100ml", "100 ml"],
  "15Kg Tin": ["15kg tin", "15kg ti", "15 kg", "15kg"],
  "5L Can": ["5l can", "5l", "5 l"],
  "20gm Powder": ["20gm powder", "20gm pdr", "20g powder", "20gm pow", "20gm"],
  "50gm Powder": ["50gm f", "50gm powder", "50g powder", "50gm pdr", "50gm"],
  "100gm Powder": ["100gm powder", "100gm pdr", "100g powder", "100gm"],
  "20gm Bar": ["20gm bar", "20g bar", "20gm"],
  "50gm Bar": ["50gm bar", "50g bar", "50gm"],
  "100gm Bar": ["100gm bar", "100g bar", "100gm"]
};

// 2. STATE STORAGE
let rates = {};
let distributors = [];
let metadata = {};
let displayNames = {};

const DEFAULT_DISPLAY_NAMES = {
  "2L": "2L",
  "1L": "1L",
  "500ml": "500ml",
  "200ml": "200ml",
  "100ml": "100ml",
  "15Kg Tin": "15Kg Tin",
  "5L Can": "5L Can",
  "20gm Powder": "20gm Pdr",
  "50gm Powder": "50gm F",
  "100gm Powder": "100gm Pdr",
  "20gm Bar": "20gm Bar",
  "50gm Bar": "50gm Bar",
  "100gm Bar": "100gm Bar"
};

// 3. INITIALIZATION
document.addEventListener("DOMContentLoaded", () => {
  initApp();
  setupEventListeners();
  lucide.createIcons();
});

// Initialize State
function initApp() {
  // Load from local storage or fall back to defaults
  const storedRates = localStorage.getItem("rg_rates");
  const storedDistributors = localStorage.getItem("rg_distributors");
  const storedMetadata = localStorage.getItem("rg_metadata");
  const storedDisplayNames = localStorage.getItem("rg_display_names");

  if (storedRates) {
    rates = JSON.parse(storedRates);
  } else {
    rates = { ...DEFAULT_RATES };
  }

  if (storedDistributors) {
    distributors = JSON.parse(storedDistributors);
    // Auto migration: filter out duplicate/leaked header rows from state and add missing places
    distributors = distributors.filter(d => {
      if (!d.name) return false;
      const n = d.name.toLowerCase();
      return !n.includes("distributor name") && 
             n !== "distributor" && 
             n !== "exe name" && 
             n !== "executive" && 
             n !== "place" && 
             n !== "location" &&
             !n.includes("sub-total") &&
             !n.includes("subtotal") &&
             !n.includes("total");
    });
    distributors.forEach(d => {
      if (!d.place) {
        d.place = getPlaceFromDistributor(d.name, d.exeName);
      }
    });
    // Persist the sanitized list immediately
    localStorage.setItem("rg_distributors", JSON.stringify(distributors));
  } else {
    distributors = (typeof SAMPLE_DISTRIBUTORS !== "undefined" && SAMPLE_DISTRIBUTORS.length > 0)
      ? JSON.parse(JSON.stringify(SAMPLE_DISTRIBUTORS))
      : [];
  }

  if (storedMetadata) {
    metadata = JSON.parse(storedMetadata);
  } else {
    metadata = { ...DEFAULT_METADATA };
  }

  if (storedDisplayNames) {
    displayNames = JSON.parse(storedDisplayNames);
  } else {
    displayNames = { ...DEFAULT_DISPLAY_NAMES };
  }

  // Populate UI inputs with state metadata
  document.getElementById("meta-district").value = metadata.district || "";
  document.getElementById("meta-prepared").value = metadata.preparedBy || "";
  document.getElementById("meta-approved").value = metadata.approvedBy || "";
  document.getElementById("meta-month").value = metadata.month || "2026-06";

  // Check theme
  const storedTheme = localStorage.getItem("rg_theme") || "light";
  document.documentElement.setAttribute("data-theme", storedTheme);

  // Initialize editable table headers visual value
  PRODUCTS.forEach(p => {
    const span = document.querySelector(`.editable-header[data-product="${p}"]`);
    if (span) {
      span.innerText = displayNames[p] || DEFAULT_DISPLAY_NAMES[p];
    }
  });

  // Handle welcome vs planner page routing based on sessionStorage visited status
  const hasVisited = sessionStorage.getItem("rg_visited") === "true";
  if (hasVisited) {
    document.getElementById("welcome-page").style.display = "none";
    document.getElementById("planner-page").style.display = "flex";
  } else {
    document.getElementById("welcome-page").style.display = "flex";
    document.getElementById("planner-page").style.display = "none";
  }

  // Render inputs and grid
  renderRatesManager();
  renderSalesGrid();
}

// 4. PERSISTENCE
function saveToLocalStorage() {
  localStorage.setItem("rg_rates", JSON.stringify(rates));
  localStorage.setItem("rg_distributors", JSON.stringify(distributors));
  localStorage.setItem("rg_metadata", JSON.stringify(metadata));
  localStorage.setItem("rg_display_names", JSON.stringify(displayNames));
}

// 5. RENDER RATES MANAGER SIDEBAR
function renderRatesManager() {
  const container = document.getElementById("rates-inputs-wrapper");
  container.innerHTML = "";

  PRODUCTS.forEach(product => {
    const value = rates[product] !== undefined ? rates[product] : DEFAULT_RATES[product];
    const displayName = displayNames[product] || product;
    
    // Create rate editor row
    const row = document.createElement("div");
    row.className = "rate-editor-row";
    row.innerHTML = `
      <span class="rate-label" id="rate-label-${product}">${displayName}</span>
      <div class="rate-input-container">
        <span class="rate-currency-prefix">₹</span>
        <input type="number" 
               class="rate-input-field" 
               data-product="${product}" 
               value="${value.toFixed(2)}" 
               step="0.01" 
               min="0">
      </div>
    `;
    container.appendChild(row);
  });

  // Attach dynamic rate changes
  container.querySelectorAll(".rate-input-field").forEach(input => {
    input.addEventListener("input", (e) => {
      const product = e.target.getAttribute("data-product");
      const val = parseFloat(e.target.value) || 0;
      rates[product] = val;
      saveToLocalStorage();
      calculateTotalsAndRender();
    });
  });
}

// 6. RENDER THE INTERACTIVE SALES GRID
function renderSalesGrid() {
  const emptyState = document.getElementById("empty-state-view");
  const scrollContainer = document.getElementById("table-scroll-container");
  
  // Show empty state overlay if no distributors loaded
  if (distributors.length === 0) {
    emptyState.style.display = "flex";
    scrollContainer.style.display = "none";
    document.getElementById("grid-record-status").innerText = "No active records";
    document.getElementById("grid-record-status").classList.remove("active");
    
    // Reset stats
    document.getElementById("stat-revenue").innerText = "₹0.00";
    document.getElementById("stat-volume").innerText = "0 Cases";
    document.getElementById("stat-distributors-count").innerText = "0";
    document.getElementById("stat-top-distributor").innerText = "-";
    document.getElementById("stat-top-value").innerText = "₹0.00";
    return;
  } else {
    emptyState.style.display = "none";
    scrollContainer.style.display = "block";
  }

  const tbody = document.getElementById("sales-table-body");
  tbody.innerHTML = "";

  const filterText = document.getElementById("search-distributors").value.toLowerCase();

  // Filter list (allows searching by distributor name, executive name, or place)
  const filtered = distributors.filter(d => {
    return d.name.toLowerCase().includes(filterText) || 
           d.exeName.toLowerCase().includes(filterText) ||
           (d.place || "").toLowerCase().includes(filterText);
  });

  // Group distributors by Place
  const groups = {};
  filtered.forEach(d => {
    const placeKey = (d.place || "KANNUR").toUpperCase();
    if (!groups[placeKey]) {
      groups[placeKey] = [];
    }
    groups[placeKey].push(d);
  });

  // Keep track of Sl No.
  let slNo = 1;
  
  const recordStatusBadge = document.getElementById("grid-record-status");
  recordStatusBadge.innerText = `${distributors.length} active records`;
  recordStatusBadge.classList.add("active");

  // Iterate over each Place Group
  Object.keys(groups).forEach(placeName => {
    const groupDistributors = groups[placeName];

    // 1. Render Group Header Row
    const headerRow = document.createElement("tr");
    headerRow.className = "exe-group-header-row";
    headerRow.innerHTML = `<td colspan="${PRODUCTS.length + 6}">Place Category: ${placeName}</td>`;
    tbody.appendChild(headerRow);

    // Initialise Group Subtotals
    const groupSubtotals = {};
    PRODUCTS.forEach(p => groupSubtotals[p] = 0);
    let groupSubtotalValue = 0;

    // 2. Render each Distributor under this Place
    groupDistributors.forEach(dist => {
      const tr = document.createElement("tr");
      tr.setAttribute("data-id", dist.id);

      // Compute Total Value for this distributor row
      let distTotalValue = 0;
      PRODUCTS.forEach(p => {
        const qty = dist.sales[p] || 0;
        const rate = rates[p] || 0;
        distTotalValue += qty * rate;
        
        // Add to subtotal sums
        groupSubtotals[p] += qty;
      });
      groupSubtotalValue += distTotalValue;

      // Sl No Column (sticky 1)
      let rowHtml = `<td class="col-sl sticky-left-1 text-center">${slNo++}</td>`;

      // Executive Name Column (sticky 2)
      rowHtml += `
        <td class="col-exe sticky-left-2">
          <span class="editable-cell-text" contenteditable="true" data-field="exeName" data-id="${dist.id}">
            ${dist.exeName}
          </span>
        </td>
      `;

      // Place Column (sticky 3)
      rowHtml += `
        <td class="col-place sticky-left-3">
          <span class="editable-cell-text" contenteditable="true" data-field="place" data-id="${dist.id}">
            ${dist.place || "KANNUR"}
          </span>
        </td>
      `;

      // Distributor Name Column (sticky 4)
      rowHtml += `
        <td class="col-distributor sticky-left-4">
          <span class="editable-cell-text" contenteditable="true" data-field="name" data-id="${dist.id}">
            ${dist.name}
          </span>
        </td>
      `;

      // Qty inputs columns (box sales counts)
      PRODUCTS.forEach(p => {
        const qtyVal = dist.sales[p] || 0;
        const rate = rates[p] || 0;
        const displayUnit = displayNames[p] || p;
        rowHtml += `
          <td class="text-center" title="${displayUnit}: ₹${rate.toFixed(2)} per unit">
            <input type="number" 
                   class="grid-qty-input" 
                   data-dist-id="${dist.id}" 
                   data-product="${p}" 
                   value="${qtyVal || ''}" 
                   placeholder="0"
                   min="0"
                   onfocus="this.select()">
          </td>
        `;
      });

      // Total Value Column
      rowHtml += `
        <td class="col-value-calculated text-right" id="dist-total-${dist.id}">
          ₹${formatCurrency(distTotalValue)}
        </td>
      `;

      // Actions Column
      rowHtml += `
        <td class="text-center">
          <button class="btn-danger-link btn-delete-dist" data-id="${dist.id}" title="Remove Row">
            <i data-lucide="trash-2" style="width: 15px; height: 15px;"></i>
          </button>
        </td>
      `;

      tr.innerHTML = rowHtml;
      tbody.appendChild(tr);
    });

    // 3. Render Place Group Subtotal Row
    const subtotalTr = document.createElement("tr");
    subtotalTr.className = "exe-group-subtotal-row";

    let subHtml = `
      <td colspan="4" class="text-right font-bold sticky-left-combined">
        ${placeName} Sub-Total:
      </td>
    `;

    PRODUCTS.forEach(p => {
      subHtml += `<td class="text-center font-bold text-info">${groupSubtotals[p]}</td>`;
    });

    subHtml += `
      <td class="col-value-calculated text-right font-bold subtotal-val-calculated">
        ₹${formatCurrency(groupSubtotalValue)}
      </td>
      <td></td>
    `;

    subtotalTr.innerHTML = subHtml;
    tbody.appendChild(subtotalTr);
  });

  // Re-create icons inside dynamically added rows
  lucide.createIcons();

  // Hook Input Quantity Changes
  tbody.querySelectorAll(".grid-qty-input").forEach(input => {
    input.addEventListener("input", handleQuantityChange);
  });

  // Hook Text Cells changes
  tbody.querySelectorAll(".editable-cell-text").forEach(cell => {
    cell.addEventListener("blur", handleTextBlur);
    cell.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        cell.blur();
      }
    });
  });

  // Hook delete buttons
  tbody.querySelectorAll(".btn-delete-dist").forEach(btn => {
    btn.addEventListener("click", handleDeleteDistributor);
  });

  // Calculate bottom foot totals
  calculateTotalsAndRender();
}

// 7. QUANTITY AND TEXT EDIT HANDLING
function handleQuantityChange(e) {
  const distId = e.target.getAttribute("data-dist-id");
  const product = e.target.getAttribute("data-product");
  const val = Math.max(0, parseInt(e.target.value) || 0);

  const distIndex = distributors.findIndex(d => d.id === distId);
  if (distIndex > -1) {
    distributors[distIndex].sales[product] = val;
    saveToLocalStorage();
    
    // Quick recalculation of specific row
    recalculateRowValue(distId);
    calculateTotalsAndRender();
  }
}

function handleTextBlur(e) {
  const distId = e.target.getAttribute("data-id");
  const field = e.target.getAttribute("data-field");
  let val = e.target.innerText.trim();

  if (!val) {
    // Restore original if empty
    const dist = distributors.find(d => d.id === distId);
    e.target.innerText = dist[field];
    return;
  }

  const distIndex = distributors.findIndex(d => d.id === distId);
  if (distIndex > -1) {
    if (field === "place" || field === "exeName") {
      val = val.toUpperCase();
      e.target.innerText = val;
    }
    distributors[distIndex][field] = val;
    saveToLocalStorage();
    
    // If we changed Executive Name or Place, full-render to regroup categories
    if (field === "exeName" || field === "place") {
      renderSalesGrid();
    }
  }
}

function handleDeleteDistributor(e) {
  const btn = e.currentTarget;
  const id = btn.getAttribute("data-id");
  if (confirm("Are you sure you want to delete this distributor record?")) {
    distributors = distributors.filter(d => d.id !== id);
    saveToLocalStorage();
    renderSalesGrid();
  }
}

// Recalculates total values for specific rows locally before full page statistics
function recalculateRowValue(distId) {
  const dist = distributors.find(d => d.id === distId);
  if (!dist) return;

  let rowTotal = 0;
  PRODUCTS.forEach(p => {
    rowTotal += (dist.sales[p] || 0) * (rates[p] || 0);
  });

  const cell = document.getElementById(`dist-total-${distId}`);
  if (cell) {
    cell.innerText = `₹${formatCurrency(rowTotal)}`;
  }
}

// 8. GLOBAL STATS AND TOTALS CALCULATION
function calculateTotalsAndRender() {
  const totalsQty = {};
  const totalsVal = {};
  PRODUCTS.forEach(p => {
    totalsQty[p] = 0;
    totalsVal[p] = 0;
  });

  let grandTotalQty = 0;
  let grandTotalVal = 0;
  let topDistributor = "-";
  let topValue = 0;

  // Track revenue by place
  const placeRevenue = {};

  // Compute all totals
  distributors.forEach(dist => {
    let rowVal = 0;
    PRODUCTS.forEach(p => {
      const qty = dist.sales[p] || 0;
      const rate = rates[p] || 0;
      const val = qty * rate;

      totalsQty[p] += qty;
      totalsVal[p] += val;
      grandTotalQty += qty;
      rowVal += val;
    });

    grandTotalVal += rowVal;

    // Track best performer distributor
    if (rowVal > topValue) {
      topValue = rowVal;
      topDistributor = dist.name;
    }

    // Track best performer place
    const distPlace = (dist.place || "KANNUR").toUpperCase();
    placeRevenue[distPlace] = (placeRevenue[distPlace] || 0) + rowVal;
  });

  // Determine top performing place
  let topPlace = "-";
  let topPlaceValue = 0;
  Object.keys(placeRevenue).forEach(pl => {
    if (placeRevenue[pl] > topPlaceValue) {
      topPlaceValue = placeRevenue[pl];
      topPlace = pl;
    }
  });

  // Calculate physical Liters and Kilograms totals
  let totalLitersSum = 0;
  let totalKgSum = 0;

  PRODUCTS.forEach(p => {
    const conv = PRODUCT_CONVERSIONS[p];
    const physicalVol = totalsQty[p] * conv.factor;
    if (conv.type === "liter") {
      totalLitersSum += physicalVol;
    } else if (conv.type === "kg") {
      totalKgSum += physicalVol;
    }
  });

  // Write product Qty sums and converted volumes in tfoot
  PRODUCTS.forEach(p => {
    // 1. Box Qty Total
    const qtyTd = document.getElementById(`total-qty-${p}`);
    if (qtyTd) qtyTd.innerText = totalsQty[p];

    // 2. Physical Volume Total (L / Kg)
    const volTd = document.getElementById(`total-vol-${p}`);
    const conv = PRODUCT_CONVERSIONS[p];
    const physicalVol = totalsQty[p] * conv.factor;
    if (volTd) volTd.innerText = `${physicalVol.toFixed(1)} ${conv.type === "liter" ? "L" : "Kg"}`;

    // 3. Monetary Value Total
    const valTd = document.getElementById(`total-val-${p}`);
    if (valTd) valTd.innerText = `₹${formatCurrency(totalsVal[p])}`;
  });

  // Grand totals inside tfoot
  document.getElementById("grand-total-qty").innerText = grandTotalQty;
  document.getElementById("grand-total-vol-calc").innerText = `${totalLitersSum.toFixed(1)} L | ${totalKgSum.toFixed(1)} Kg`;
  document.getElementById("grand-total-val").innerText = `₹${formatCurrency(grandTotalVal)}`;

  // Update top stats cards with premium dynamic animations
  animateValue("stat-revenue", grandTotalVal, true);
  document.getElementById("stat-volume").innerText = `${totalLitersSum.toLocaleString(undefined, {minimumFractionDigits:1, maximumFractionDigits:1})} L | ${totalKgSum.toLocaleString(undefined, {minimumFractionDigits:1, maximumFractionDigits:1})} Kg`;
  document.getElementById("stat-distributors-count").innerText = distributors.length;
  
  // Best Performing Place
  document.getElementById("stat-top-place").innerText = topPlace;
  document.getElementById("stat-top-place-value").innerText = topPlaceValue > 0 ? `₹${formatCurrency(topPlaceValue)}` : "₹0.00";

  // Best Performing Distributor
  document.getElementById("stat-top-distributor").innerText = topDistributor;
  document.getElementById("stat-top-value").innerText = topValue > 0 ? `₹${formatCurrency(topValue)}` : "₹0.00";
}

// High-performance requestAnimationFrame numeric easing counter
function animateValue(id, endValue, isCurrency) {
  const obj = document.getElementById(id);
  if (!obj) return;
  
  // Parse starting value dynamically from the active text element
  let startValue = 0;
  const currentText = obj.innerText.replace(/[₹,]/g, "").trim();
  if (currentText && !isNaN(parseFloat(currentText))) {
    startValue = parseFloat(currentText);
  }
  
  // If the numbers are identical, set immediately and exit
  if (Math.abs(startValue - endValue) < 0.01) {
    if (isCurrency) {
      obj.innerText = `₹${formatCurrency(endValue)}`;
    } else {
      obj.innerText = endValue.toLocaleString();
    }
    return;
  }

  const duration = 400; // Easing animation duration in milliseconds
  const startTime = performance.now();
  
  function updateNumber(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    
    // Smooth ease-out quad curve
    const easeProgress = progress * (2 - progress);
    const currentValue = startValue + (endValue - startValue) * easeProgress;
    
    if (isCurrency) {
      obj.innerText = `₹${formatCurrency(currentValue)}`;
    } else {
      obj.innerText = Math.round(currentValue).toLocaleString();
    }
    
    if (progress < 1) {
      requestAnimationFrame(updateNumber);
    } else {
      // Hard clamp to final precision value on completion
      if (isCurrency) {
        obj.innerText = `₹${formatCurrency(endValue)}`;
      } else {
        obj.innerText = endValue.toLocaleString();
      }
    }
  }
  
  requestAnimationFrame(updateNumber);
}

function formatCurrency(num) {
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

// 9. EVENT LISTENERS SETUP
function setupEventListeners() {
  // Page routing listeners (Welcome Screen <-> Sales Planner)
  const launchBtn = document.getElementById("btn-launch-planner");
  if (launchBtn) {
    launchBtn.addEventListener("click", () => {
      document.getElementById("welcome-page").style.display = "none";
      document.getElementById("planner-page").style.display = "flex";
      sessionStorage.setItem("rg_visited", "true");
      // Trigger a resize event to layout table headers properly when planner renders
      window.dispatchEvent(new Event('resize'));
    });
  }

  const backBtn = document.getElementById("btn-back-to-welcome");
  if (backBtn) {
    backBtn.addEventListener("click", () => {
      document.getElementById("welcome-page").style.display = "flex";
      document.getElementById("planner-page").style.display = "none";
      sessionStorage.removeItem("rg_visited");
    });
  }

  // Theme toggle listener
  document.getElementById("theme-toggle").addEventListener("click", () => {
    const currentTheme = document.documentElement.getAttribute("data-theme");
    const newTheme = currentTheme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("rg_theme", newTheme);
  });

  // Accordion Rates editor
  const ratesToggle = document.getElementById("rates-toggle");
  const ratesCard = document.querySelector(".rates-card");
  ratesToggle.addEventListener("click", () => {
    ratesCard.classList.toggle("collapsed");
  });

  // Search box listener
  document.getElementById("search-distributors").addEventListener("input", () => {
    renderSalesGrid();
  });

  // Reset rates listener
  document.getElementById("btn-reset-rates").addEventListener("click", () => {
    if (confirm("Reset all product prices to their base values?")) {
      rates = { ...DEFAULT_RATES };
      saveToLocalStorage();
      renderRatesManager();
      renderSalesGrid();
    }
  });

  // Clear data listener
  document.getElementById("btn-clear-all").addEventListener("click", () => {
    if (confirm("WARNING: Are you sure you want to delete all distributors and sales quantities? This action cannot be undone.")) {
      distributors = [];
      saveToLocalStorage();
      renderSalesGrid();
    }
  });

  // Excel Upload Triggers
  const uploadInput = document.getElementById("input-upload-excel");
  const triggerBtns = [
    document.getElementById("btn-upload-trigger"),
    document.getElementById("btn-empty-upload-trigger")
  ];

  triggerBtns.forEach(btn => {
    if (btn) {
      btn.addEventListener("click", () => uploadInput.click());
    }
  });

  uploadInput.addEventListener("change", handleExcelUpload);

  // Hook editable spans for product unit renames
  document.querySelectorAll(".editable-header").forEach(span => {
    span.addEventListener("blur", (e) => {
      const product = e.target.getAttribute("data-product");
      const newName = e.target.innerText.trim();
      if (newName) {
        displayNames[product] = newName;
        saveToLocalStorage();
        
        // Re-render rates panel labels and grid tooltips
        renderRatesManager();
        calculateTotalsAndRender();
      } else {
        // Restore
        e.target.innerText = displayNames[product] || product;
      }
    });

    span.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        span.blur();
      }
    });
  });

  // Modal actions
  const modal = document.getElementById("modal-distributor");
  const openModalBtns = [
    document.getElementById("btn-add-distributor"),
    document.getElementById("btn-add-distributor-bottom")
  ];
  const closeModalBtn = document.getElementById("btn-close-modal");
  const cancelModalBtn = document.getElementById("btn-cancel-modal");
  const addDistForm = document.getElementById("form-add-distributor");

  openModalBtns.forEach(btn => {
    if (btn) {
      btn.addEventListener("click", () => {
        modal.classList.add("show");
        document.getElementById("form-exe-name").focus();
      });
    }
  });

  const closeModal = () => {
    modal.classList.remove("show");
    addDistForm.reset();
  };

  closeModalBtn.addEventListener("click", closeModal);
  cancelModalBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  addDistForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const exeName = document.getElementById("form-exe-name").value.trim().toUpperCase();
    const place = document.getElementById("form-place").value.trim().toUpperCase();
    const distName = document.getElementById("form-distributor-name").value.trim();

    if (exeName && place && distName) {
      const sales = {};
      PRODUCTS.forEach(p => sales[p] = 0);

      const newDist = {
        id: "dist_" + Date.now(),
        exeName,
        place,
        name: distName,
        sales
      };

      distributors.push(newDist);
      saveToLocalStorage();
      closeModal();
      renderSalesGrid();
    }
  });

  // Metadata input listeners
  const updateMetadataState = () => {
    metadata.district = document.getElementById("meta-district").value.trim();
    metadata.preparedBy = document.getElementById("meta-prepared").value.trim();
    metadata.approvedBy = document.getElementById("meta-approved").value.trim();
    metadata.month = document.getElementById("meta-month").value;
    saveToLocalStorage();
  };

  document.getElementById("meta-district").addEventListener("input", updateMetadataState);
  document.getElementById("meta-prepared").addEventListener("input", updateMetadataState);
  document.getElementById("meta-approved").addEventListener("input", updateMetadataState);
  document.getElementById("meta-month").addEventListener("input", updateMetadataState);

  // Excel export trigger
  document.getElementById("btn-export-excel").addEventListener("click", exportToExcel);
}

// ==========================================================================
// 10. PREMIUM SHEETJS EXCEL IMPORT WORKFLOW
// ==========================================================================
function handleExcelUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(evt) {
    try {
      const data = new Uint8Array(evt.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      
      if (workbook.SheetNames.length === 0) {
        throw new Error("The uploaded Excel workbook contains no sheets.");
      }

      // Read first sheet
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      
      // Parse to 2D Array
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
      if (rows.length === 0) {
        throw new Error("The active Excel sheet is empty.");
      }

      parseExcelWorkbookData(rows);

      // Clear input
      e.target.value = "";
      alert("Spreadsheet imported successfully! All records, metadata, and rates loaded into your planner.");
    } catch (err) {
      alert(`Import Failed: ${err.message}`);
      console.error(err);
      e.target.value = "";
    }
  };
  
  reader.readAsArrayBuffer(file);
}

// Parses 2D Excel row array into the dynamic application state
function parseExcelWorkbookData(rows) {
  const parsedDistributors = [];
  const parsedRates = { ...rates };
  const parsedMetadata = { ...metadata };
  let parsedDisplayNames = { ...displayNames };

  let headerRowIdx = -1;
  let exeColIdx = -1;
  let placeColIdx = -1;
  let distColIdx = -1;
  const productColMap = {}; // Maps product id -> col index

  // 1. SCAN ROWS FOR METADATA AND PRICE TABLE
  for (let r = 0; r < Math.min(rows.length, 12); r++) {
    const row = rows[r] || [];
    for (let c = 0; c < row.length; c++) {
      const val = row[c] ? row[c].toString().trim() : "";
      if (!val) continue;

      if (val.includes("PRIMARY PLAN")) {
        parsedMetadata.month = parseMonthFromTitle(val);
      }
      if (val.toLowerCase().startsWith("district")) {
        const parts = val.split(":");
        if (parts.length > 1) {
          parsedMetadata.district = cleanMetaValue(parts[1]);
        } else if (row[c + 1]) {
          parsedMetadata.district = cleanMetaValue(row[c + 1]);
        }
      }
      if (val.toLowerCase().includes("prepared by")) {
        const parts = val.split(":");
        if (parts.length > 1) {
          parsedMetadata.preparedBy = cleanMetaValue(parts[1]);
        } else if (row[c + 1]) {
          parsedMetadata.preparedBy = cleanMetaValue(row[c + 1]);
        }
      }
      if (val.toLowerCase().includes("approved by")) {
        const parts = val.split(":");
        if (parts.length > 1) {
          parsedMetadata.approvedBy = cleanMetaValue(parts[1]);
        } else if (row[c + 1]) {
          parsedMetadata.approvedBy = cleanMetaValue(row[c + 1]);
        }
      }
    }
  }

  // 2. SCAN FOR THE PRICE REFERENCE TABLE (Usually column S and T, index 18 and 19)
  for (let r = 2; r < Math.min(rows.length, 25); r++) {
    const row = rows[r] || [];
    for (let c = 0; c < row.length; c++) {
      const val = row[c] ? row[c].toString().toLowerCase().trim() : "";
      if (val === "price reference table" || val === "product name" || val === "product" || val === "product name rate") {
        for (let rateRowIdx = r + 1; rateRowIdx < Math.min(rows.length, r + 20); rateRowIdx++) {
          const rateRow = rows[rateRowIdx] || [];
          const pName = rateRow[c] ? rateRow[c].toString().trim() : "";
          const pRate = parseFloat(rateRow[c + 1]);
          
          if (pName && !isNaN(pRate)) {
            const matchedKey = matchProductKey(pName);
            if (matchedKey) {
              parsedRates[matchedKey] = pRate;
            }
          }
        }
        break;
      }
    }
  }

  // 3. FIND TABLE HEADER ROW (Contains "distributor name" or "distributor")
  for (let r = 2; r < Math.min(rows.length, 15); r++) {
    const row = rows[r] || [];
    let isHeader = false;
    for (let c = 0; c < row.length; c++) {
      const val = row[c] ? row[c].toString().toLowerCase().trim() : "";
      if (val.includes("distributor name") || val === "distributor") {
        isHeader = true;
        distColIdx = c;
        break;
      }
    }

    if (isHeader) {
      headerRowIdx = r;
      
      // Let's find Executive Name and Place columns in this row or adjacent columns
      for (let c = 0; c < row.length; c++) {
        const val = row[c] ? row[c].toString().toLowerCase().trim() : "";
        if (val.includes("exe name") || val === "exe" || val === "executive") {
          exeColIdx = c;
        }
        if (val.includes("place") || val === "location" || val === "town" || val === "city") {
          placeColIdx = c;
        }
      }
      
      // If exeColIdx not found, check index 1
      if (exeColIdx === -1) exeColIdx = 1;
      
      // Now, scan both this row (headerRowIdx) and the row below (headerRowIdx + 1) for products!
      const rowCurrent = rows[headerRowIdx] || [];
      const rowNext = rows[headerRowIdx + 1] || [];
      
      PRODUCTS.forEach(p => {
        // Look in current header row
        for (let c = 0; c < rowCurrent.length; c++) {
          const val = rowCurrent[c] ? rowCurrent[c].toString().toLowerCase().trim() : "";
          if (val && matchProductKey(val) === p) {
            productColMap[p] = c;
            
            // Map display name if it's different
            const originalText = rowCurrent[c].toString().trim();
            if (originalText && originalText.toLowerCase() !== p.toLowerCase()) {
              parsedDisplayNames[p] = originalText;
            }
          }
        }
        
        // If not found in current header row, check the row below (for double headers)
        if (productColMap[p] === undefined) {
          for (let c = 0; c < rowNext.length; c++) {
            const val = rowNext[c] ? rowNext[c].toString().toLowerCase().trim() : "";
            if (val && matchProductKey(val) === p) {
              productColMap[p] = c;
              
              const originalText = rowNext[c].toString().trim();
              if (originalText && originalText.toLowerCase() !== p.toLowerCase()) {
                parsedDisplayNames[p] = originalText;
              }
            }
          }
        }
      });
      break;
    }
  }

  if (headerRowIdx === -1 || distColIdx === -1) {
    throw new Error("Could not find table headers. Make sure 'Distributor Name' column is present.");
  }

  // 4. PARSE DISTRIBUTORS ROWS (starting from either headerRowIdx + 1 or headerRowIdx + 2 depending on double-header)
  let dataStartRowIdx = headerRowIdx + 1;
  const rowNext = rows[headerRowIdx + 1] || [];
  let nextRowHasProducts = false;
  for (let c = 0; c < rowNext.length; c++) {
    const val = rowNext[c] ? rowNext[c].toString().toLowerCase().trim() : "";
    if (val && matchProductKey(val)) {
      nextRowHasProducts = true;
      break;
    }
  }
  if (nextRowHasProducts) {
    dataStartRowIdx = headerRowIdx + 2;
  }

  let currentExe = "RIBIN";
  
  for (let r = dataStartRowIdx; r < rows.length; r++) {
    const row = rows[r] || [];
    if (row.length === 0) continue;

    const distName = row[distColIdx] ? row[distColIdx].toString().trim() : "";
    if (!distName) continue;

    // Filter out total/subtotal summary rows and duplicate table headers
    const distLower = distName.toLowerCase();
    if (distLower.includes("sub-total") || 
        distLower.includes("subtotal") || 
        distLower.includes("total") || 
        distLower.includes("value") || 
        distLower.includes("volume") ||
        distLower.includes("distributor name") ||
        distLower === "distributor" ||
        distLower === "exe name" ||
        distLower === "executive" ||
        distLower === "place" ||
        distLower === "location") {
      continue;
    }

    // Extract Exe Name if present
    const exeName = row[exeColIdx] ? row[exeColIdx].toString().trim() : "";
    if (exeName) {
      currentExe = exeName.toUpperCase();
    }

    // Extract Place if present, else run smart resolver
    const placeVal = placeColIdx !== -1 && row[placeColIdx]
      ? row[placeColIdx].toString().trim().toUpperCase()
      : getPlaceFromDistributor(distName, currentExe);

    // Extract Quantities for products
    const sales = {};
    PRODUCTS.forEach(p => {
      const colIdx = productColMap[p];
      const qtyVal = colIdx !== undefined ? parseInt(row[colIdx]) || 0 : 0;
      sales[p] = qtyVal;
    });

    parsedDistributors.push({
      id: "dist_" + Date.now() + "_" + Math.random().toString(36).substr(2, 5),
      exeName: currentExe,
      place: placeVal,
      name: distName,
      sales
    });
  }

  if (parsedDistributors.length === 0) {
    throw new Error("No valid distributor sales rows found in the spreadsheet.");
  }

  // 5. UPDATE GLOBAL STATE
  distributors = parsedDistributors;
  rates = parsedRates;
  metadata = parsedMetadata;
  displayNames = parsedDisplayNames;

  // Sync inputs
  document.getElementById("meta-district").value = metadata.district || "";
  document.getElementById("meta-prepared").value = metadata.preparedBy || "";
  document.getElementById("meta-approved").value = metadata.approvedBy || "";
  document.getElementById("meta-month").value = metadata.month || "2026-06";

  // Sync header labels in page
  PRODUCTS.forEach(p => {
    const span = document.querySelector(`.editable-header[data-product="${p}"]`);
    if (span) {
      span.innerText = displayNames[p] || DEFAULT_DISPLAY_NAMES[p];
    }
  });

  saveToLocalStorage();
  renderRatesManager();
  renderSalesGrid();
}

// Matches clean product string to internal product constants using pattern patterns
function matchProductKey(str) {
  const s = str.toLowerCase().trim();
  
  // Direct matches
  for (let key of PRODUCTS) {
    if (key.toLowerCase() === s) return key;
  }

  // Pattern checks
  for (let key in HEADER_PATTERNS) {
    const patterns = HEADER_PATTERNS[key];
    for (let pat of patterns) {
      if (s === pat || s.startsWith(pat) || s.includes(pat)) {
        // Avoid bar and powder overlaps
        if (key.includes("Bar") && s.includes("powder")) continue;
        if (key.includes("Powder") && s.includes("bar")) continue;
        return key;
      }
    }
  }
  return null;
}

// Parses string month like "PRIMARY PLAN - JUN-26" back to standard "YYYY-MM"
function parseMonthFromTitle(title) {
  if (!title) return "2026-06";
  const str = title.toString().toUpperCase();
  const months = {
    "JAN": "01", "FEB": "02", "MAR": "03", "APR": "04", "MAY": "05", "JUN": "06", 
    "JUL": "07", "AUG": "08", "SEP": "09", "OCT": "10", "NOV": "11", "DEC": "12",
    "JANUARY": "01", "FEBRUARY": "02", "MARCH": "03", "APRIL": "04", "MAY": "05", "JUNE": "06",
    "JULY": "07", "AUGUST": "08", "SEPTEMBER": "09", "OCTOBER": "10", "NOVEMBER": "11", "DECEMBER": "12"
  };
  
  for (let key in months) {
    if (str.includes(key)) {
      // Find year digits
      const match = str.match(/\d+/);
      let year = "2026";
      if (match) {
        let yr = match[0];
        if (yr.length === 2) year = "20" + yr;
        else if (yr.length === 4) year = yr;
      }
      return `${year}-${months[key]}`;
    }
  }
  return "2026-06";
}

function cleanMetaValue(val) {
  if (!val) return "";
  return val.toString().replace(/_/g, "").trim();
}

// ==========================================================================
// 11. PREMIUM SHEETJS EXCEL EXPORT WORKFLOW
// ==========================================================================
function exportToExcel() {
  if (distributors.length === 0) {
    alert("Please add some distributor sales records or upload an Excel sheet before exporting.");
    return;
  }

  // Construct sheet cells array
  const ws_data = [];

  // 1. Dynamic Plan Title Header
  let formattedMonth = "JUNE-26";
  if (metadata.month) {
    const parts = metadata.month.split("-");
    if (parts.length === 2) {
      const yearShort = parts[0].slice(-2);
      const monthNames = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
      const monthIdx = parseInt(parts[1], 10) - 1;
      if (monthIdx >= 0 && monthIdx < 12) {
        formattedMonth = `${monthNames[monthIdx]}-${yearShort}`;
      }
    }
  }
  
  ws_data.push(["", "", "", "", `PRIMARY SALES PLAN - ${formattedMonth}`, "", "", "", "", "", "", "", "", "", "", "", ""]);
  ws_data.push([]); // blank

  // 2. Metadata details
  ws_data.push([
    "District:", metadata.district, "", 
    "Prepared By:", metadata.preparedBy, "", 
    "Approved By:", metadata.approvedBy || "Not Approved Yet"
  ]);
  ws_data.push([]); // blank

  // 3. Category Group Headers (Row index 4)
  ws_data.push([
    "Sl.No", 
    "Exe Name", 
    "Place",
    "Distributor Name", 
    "RG OIL", "", "", "", "", "", "", 
    "RG Asafoetida Powder", "", "", 
    "RG Asafoetida Bar", "", "", 
    "Total Value"
  ]);

  // 4. Product Headers (Row index 5)
  const productHeaderRow = ["", "", "", ""];
  PRODUCTS.forEach(p => {
    productHeaderRow.push(displayNames[p] || p);
  });
  productHeaderRow.push("");
  ws_data.push(productHeaderRow);

  // Group distributors by Place
  const groups = {};
  distributors.forEach(d => {
    const placeKey = (d.place || "KANNUR").toUpperCase();
    if (!groups[placeKey]) {
      groups[placeKey] = [];
    }
    groups[placeKey].push(d);
  });

  // Global sums tracker
  const globalQty = {};
  const globalVal = {};
  PRODUCTS.forEach(p => {
    globalQty[p] = 0;
    globalVal[p] = 0;
  });
  let grandTotalValue = 0;
  let grandTotalQty = 0;

  let rowCounter = 1;

  // 5. Populate Data Rows and Subtotals
  Object.keys(groups).forEach(placeName => {
    const list = groups[placeName];
    
    // Group subtotal counters
    const groupQty = {};
    PRODUCTS.forEach(p => groupQty[p] = 0);
    let groupValSum = 0;

    // Add each distributor in the group
    list.forEach(dist => {
      let rowValueSum = 0;
      const row = [rowCounter++];
      row.push(dist.exeName);
      row.push(dist.place || "KANNUR");
      row.push(dist.name);

      PRODUCTS.forEach(p => {
        const q = dist.sales[p] || 0;
        row.push(q || "");
        groupQty[p] += q;
        globalQty[p] += q;
        grandTotalQty += q;
        rowValueSum += q * (rates[p] || 0);
      });

      row.push(rowValueSum); // Add Total Value column
      ws_data.push(row);
      
      groupValSum += rowValueSum;
      grandTotalValue += rowValueSum;
    });

    // Group Subtotal Row (grouped by Place)
    const subtotalRow = ["", "", "", `${placeName} Sub-Total`];
    PRODUCTS.forEach(p => {
      subtotalRow.push(groupQty[p] || "");
    });
    subtotalRow.push(groupValSum);
    ws_data.push(subtotalRow);
  });

  // 6. Append Grand Totals (Units Quantity)
  const qtyTotalRow = ["", "", "", "Total Volume (Units)"];
  PRODUCTS.forEach(p => {
    qtyTotalRow.push(globalQty[p] || 0);
  });
  qtyTotalRow.push(grandTotalQty);
  ws_data.push(qtyTotalRow);

  // 7. Append Physical Volume Conversion (Liters / Kg totals)
  const volTotalRow = ["", "", "", "Physical Volume (Ltr/Kg)"];
  let totalLitersSum = 0;
  let totalKgSum = 0;
  PRODUCTS.forEach(p => {
    const conv = PRODUCT_CONVERSIONS[p];
    const volVal = globalQty[p] * conv.factor;
    volTotalRow.push(`${volVal.toFixed(1)} ${conv.type === "liter" ? "L" : "Kg"}`);
    if (conv.type === "liter") {
      totalLitersSum += volVal;
    } else {
      totalKgSum += volVal;
    }
  });
  volTotalRow.push(`${totalLitersSum.toFixed(1)} L | ${totalKgSum.toFixed(1)} Kg`);
  ws_data.push(volTotalRow);

  // 8. Append Grand Totals (Monetary Value)
  const valTotalRow = ["", "", "", "Total Value (₹)"];
  PRODUCTS.forEach(p => {
    const sumVal = globalQty[p] * (rates[p] || 0);
    valTotalRow.push(sumVal || 0);
  });
  valTotalRow.push(grandTotalValue);
  ws_data.push(valTotalRow);

  // 9. Create workbook & worksheet from Array of Arrays
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(ws_data);

  // 10. Merges Setup (to recreate category groupings elegantly)
  ws["!merges"] = [
    // Title block
    { s: { r: 0, c: 4 }, e: { r: 0, c: 8 } },
    
    // Category headers merges
    { s: { r: 4, c: 0 }, e: { r: 5, c: 0 } }, // Sl.No
    { s: { r: 4, c: 1 }, e: { r: 5, c: 1 } }, // Exe Name
    { s: { r: 4, c: 2 }, e: { r: 5, c: 2 } }, // Place
    { s: { r: 4, c: 3 }, e: { r: 5, c: 3 } }, // Distributor Name
    
    { s: { r: 4, c: 4 }, e: { r: 4, c: 10 } }, // RG OIL (colspan=7)
    { s: { r: 4, c: 11 }, e: { r: 4, c: 13 } }, // RG Asafoetida Powder (colspan=3)
    { s: { r: 4, c: 14 }, e: { r: 4, c: 16 } }, // RG Asafoetida Bar (colspan=3)
    
    { s: { r: 4, c: 17 }, e: { r: 5, c: 17 } }, // Total Value
  ];

  // 11. Generate Product Price Reference Table on column S and T (index 18 and 19)
  const priceRefHeader = [["Product", "Active Rate (₹)"]];
  const priceRefRows = PRODUCTS.map(p => [displayNames[p] || p, rates[p] || 0]);
  
  XLSX.utils.sheet_add_aoa(ws, [["PRICE REFERENCE TABLE"]], { origin: "S3" });
  XLSX.utils.sheet_add_aoa(ws, priceRefHeader, { origin: "S4" });
  XLSX.utils.sheet_add_aoa(ws, priceRefRows, { origin: "S5" });

  // 12. Column Widths formatting (to prevent #### or cut-offs)
  ws["!cols"] = [
    { wch: 6 },   // Sl.No
    { wch: 15 },  // Exe Name
    { wch: 15 },  // Place
    { wch: 28 },  // Distributor Name
    { wch: 8 },   // 2L
    { wch: 8 },   // 1L
    { wch: 8 },   // 500ml
    { wch: 8 },   // 200ml
    { wch: 8 },   // 100ml
    { wch: 11 },  // 15Kg Tin
    { wch: 9 },   // 5L Can
    { wch: 11 },  // 20gm Powder
    { wch: 11 },  // 50gm Powder
    { wch: 11 },  // 100gm Powder
    { wch: 9 },   // 20gm Bar
    { wch: 9 },   // 50gm Bar
    { wch: 9 },   // 100gm Bar
    { wch: 16 },  // Total Value
    { wch: 4 },   // spacer
    { wch: 16 },  // Price Ref Product
    { wch: 14 }   // Price Ref Rate
  ];

  // Append sheet to workbook and trigger download
  XLSX.utils.book_append_sheet(wb, ws, "Sales Plan");
  
  const fileName = `RG_Sales_Plan_${formattedMonth.replace('-', '_')}.xlsx`;
  XLSX.writeFile(wb, fileName);
}
