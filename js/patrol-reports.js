/* ===== Trespass Notice + Impound Report + Parking Ticket + Traffic Infraction Report =====
   All four forms share one engine. The report is a plain HTML table that pastes straight into
   the MDC. Everything here is self-contained: districts and streets come from the Arrest
   Report data already in index.html (and so does the penal code used for the charges and
   fines), vehicle names from js/vehicles-data.js. */
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (v) =>
    String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const clean = (v) => String(v || "").replace(/_/g, " ").replace(/\s+/g, " ").trim();
  const badgeNum = (v) => String(v || "").trim().replace(/^#/, "");
  const DATA = (() => {
    try {
      return JSON.parse($("ar-data").textContent);
    } catch (e) {
      return {};
    }
  })();
  const PLACES = { districts: DATA.districts || [], streets: DATA.streets || [] };
  const PENAL = {};
  (DATA.penal || []).forEach((c) => (PENAL[c.id] = c));
  const VEHICLES = Array.isArray(window.VEHICLE_NAMES) ? window.VEHICLE_NAMES : [];

  /* ---------------- shared report pieces ---------------- */
  const H3 = "font-family:Arial,sans-serif;font-weight:700;font-size:1.125rem;margin-bottom:.5rem";
  const TD = "border:1px solid black;padding:.5rem";
  const lab = (l) => `<strong style="font-family:Arial,sans-serif">${l}</strong>`;
  const cell = (w, l, v, extra) => `<td style="${TD};width:${w}${extra || ""}">${lab(l)} ${v}</td>`;
  const section = (title, rows) =>
    `<tr><td colspan="3" style="border-top:2px solid black;padding:.5rem"><div style="${H3}">${title}</div><table style="width:100%;border-collapse:collapse"><tbody>${rows}</tbody></table></td></tr>`;
  const frame = (subtitle, body) =>
    `<table style="width:100%;font-family:'Times New Roman',serif;border-collapse:collapse;border:4px solid black;background-color:white;color:black;"><tbody><tr><td colspan="3" style="text-align:center;padding:1rem 1rem 2rem"><div style="font-family:Arial,sans-serif;font-size:2rem;font-weight:700;text-transform:uppercase;text-align:center;margin:0">COUNTY OF LOS SANTOS</div><div style="font-family:Arial,sans-serif;font-size:1.5rem;font-weight:600;text-align:center;margin:0">${subtitle}</div></td></tr>${body}</tbody></table>`;
  const generalRows = (m) =>
    section(
      "1. GENERAL INFORMATION",
      `<tr>${cell("33.33%", "A. DATE:", esc(m.date))}${cell("33.33%", "B. TIME (24HR):", esc(m.time))}${cell("33.33%", "C. CALLSIGN:", esc(m.callsign))}</tr>`,
    );
  const officerRows = (m) =>
    section(
      "2. OFFICER INFORMATION",
      m.officers
        .map(
          (o) =>
            `<tr>${cell("41.66%", "A. OFFICER NAME:", esc(o.name))}${cell("33.33%", "B. RANK:", esc(o.rank))}${cell("25%", "C. BADGE:", "#" + esc(o.badge))}</tr>`,
        )
        .join(""),
    );

  /* ---------------- the two report types ---------------- */
  const KINDS = {
    trespass: {
      label: "Trespass Notice",
      fields: ["suspect", "duration", "gender", "race", "age", "property", "manager", "phone"],
      required: [
        ["suspect", "Full name"],
        ["duration", "Duration of trespass"],
        ["property", "Property"],
        ["manager", "Manager / owner name"],
        ["phone", "Manager / owner phone"],
      ],
      recordName: (m) => m.suspect,
      titleNeed: ["property", "Enter the property first"],
      title: (m) => `TRESPASS NOTICE - ${m.property}`,
      build(m) {
        const officersInline = m.officers
          .map((o) => `<strong>${esc([o.rank, o.name].filter(Boolean).join(" "))}</strong>`)
          .join(", ");
        const details =
          section(
            "3. LOCATION DETAILS",
            `<tr>${cell("100%", "A. PROPERTY:", esc(m.property))}</tr>`,
          ) +
          section(
            "4. TRESPASS DETAILS",
            `<tr>${cell("50%", "A. TRESPASSED INDIVIDUAL:", esc(m.suspect))}${cell("50%", "B. DURATION OF TRESPASS:", esc(m.duration))}</tr>` +
              `<tr>${cell("50%", "C. GENDER:", esc(m.gender))}${cell("50%", "D. RACE:", esc(m.race))}</tr>` +
              `<tr><td colspan="2" style="${TD}">${lab("E. AGE:")} ${esc(m.age)}</td></tr>` +
              `<tr>${cell("50%", "F. MANAGER/OWNER ON BEHALF OF:", esc(m.manager))}${cell("50%", "G. MANAGER/OWNER PHONE:", esc(m.phone))}</tr>`,
          );
        const letter = `<tr><td colspan="3" style="border-top:2px solid black;padding:.5rem"><p style="font-family:'Times New Roman',serif;text-align:justify">This letter serves as official notification that you, <strong>${esc(m.suspect)}</strong>, are hereby trespassed from the property located at <strong>${esc(m.property)}</strong>. This notice is effective immediately and will remain in effect for the duration of <strong>${esc(m.duration)}</strong>. Your presence on the aforementioned property from this date forward will be deemed unlawful and may result in your arrest and prosecution under applicable state and local laws. This notice has been issued by me, ${officersInline}, on behalf of the property management represented by <strong>${esc(m.manager)}</strong>.</p></td></tr>`;
        return frame("Trespass Notice", generalRows(m) + officerRows(m) + details + letter);
      },
    },
    impound: {
      label: "Impound Report",
      fields: ["model", "owner", "plate", "district", "street", "duration", "reason"],
      required: [
        ["model", "Make & model"],
        ["duration", "Duration of impound"],
        ["reason", "Impound reason"],
      ],
      recordName: (m) => m.owner,
      titleNeed: ["model", "Enter the make & model first"],
      title: (m) => `${m.model} - ${m.plate}`,
      build(m) {
        const na = (v) => (v ? esc(v) : "N/A");
        const vehicle = section(
          "3. VEHICLE INFORMATION",
          `<tr>${cell("50%", "A. MAKE &amp; MODEL:", esc(m.model))}${cell("50%", "B. IDENTIFICATION PLATE:", na(m.plate))}</tr>` +
            `<tr>${cell("50%", "C. REGISTERED OWNER:", na(m.owner))}${cell("50%", "D. REGISTRATION:", m.registered ? "Valid" : "Expired/None")}</tr>`,
        );
        const where = section(
          "4. LOCATION OF IMPOUND",
          `<tr>${cell("50%", "A. DISTRICT:", esc(m.district))}${cell("50%", "B. STREET:", esc(m.street))}</tr>`,
        );
        const days = m.duration ? `${esc(m.duration)} Day(s)` : "";
        const details = section(
          "5. IMPOUND DETAILS",
          `<tr><td style="${TD};width:25%">${lab("A. DURATION:")} ${days}</td><td style="${TD};width:75%;white-space:pre-wrap">${lab("B. REASON:")}<br/>${esc(m.reason)}</td></tr>`,
        );
        return frame("Vehicle Impound Report", generalRows(m) + officerRows(m) + vehicle + where + details);
      },
    },
    parking: {
      label: "Parking Ticket",
      fields: ["model", "owner", "plate", "insdate", "instime", "district", "street"],
      required: [
        ["model", "Make & model"],
        ["owner", "Registered owner", (m) => m.registered],
        ["plate", "Identification plate", (m) => m.registered],
        ["district", "District"],
        ["street", "Street"],
        ["reasons", "Parking violation"],
        ["charges", "Charge"],
      ],
      recordName: (m) => m.owner,
      titleNeed: ["model", "Enter the make & model first"],
      title: (m) => `PARKING TICKET - ${m.model}${m.plate ? " - " + m.plate : ""}`,
      extra(m) {
        vehicleExtra("parking", m);
        m.reasons = [...document.querySelectorAll("#parking-reasons input:checked")].map((b) => REASONS[+b.dataset.reason].v);
        m.photos = [...document.querySelectorAll("#parking-photos .pr-photo")].map((i) => i.value.trim()).filter((u) => /^https?:\/\/\S+$/i.test(u));
      },
      before() {
        if (syncAuto("parking")) renderCharges("parking", true);
      },
      after(m, ready) {
        vehicleAfter("parking", m);
        afterCharges("parking", m, ready);
      },
      reset() {
        document.querySelectorAll("#parking-reasons input").forEach((b) => (b.checked = false));
        $("parking-photos").replaceChildren();
        prAddPhoto("parking", true);
      },
      build(m) {
        const vehicle = vehicleRows("3. VEHICLE INFORMATION", m, false);
        const where = section("4. LOCATION OF CITATION", `<tr>${cell("50%", "A. DISTRICT:", esc(m.district))}${cell("50%", "B. STREET:", esc(m.street))}</tr>`);
        const photos = section(
          "5. EVIDENCE",
          `<tr><td style="${TD};width:100%">${lab("PHOTOGRAPH(S):")}<br/>${m.photos.map((u) => `<img src="${esc(u)}" style="max-width: 100%; max-height: 200px;" /><br/>`).join("")}</td></tr>`,
        );
        const reasons = section(
          "7. PARKING VIOLATION(S)",
          REASONS.map(
            (r) =>
              `<tr><td style="padding: .25rem; border: 1px solid black;">${esc(r.v)}</td><td style="width: 40px; text-align: center; border: 1px solid black;">${m.reasons.includes(r.v) ? "X" : ""}</td></tr>`,
          ).join(""),
        );
        const general = section("1. GENERAL INFORMATION", `<tr>${cell("50%", "A. DATE:", esc(m.date))}${cell("50%", "B. TIME (24HR):", esc(m.time))}</tr>`);
        return frame("Parking Ticket", general + officerRows(m) + vehicle + where + photos + chargeSection("6. CHARGES", m.charges) + reasons);
      },
    },
    infraction: {
      label: "Traffic Infraction Report",
      fields: ["defendant", "license", "model", "tint", "owner", "plate", "insdate", "instime", "district", "street", "narrative", "dashcam", "additional"],
      raw: ["narrative", "dashcam", "additional"],
      required: [
        ["defendant", "Defendant's name"],
        ["model", "Make & model"],
        ["owner", "Registered owner", (m) => m.registered],
        ["plate", "Identification plate", (m) => m.registered],
        ["district", "District"],
        ["street", "Street"],
        ["charges", "Citation"],
        ["narrative", "Narrative"],
        ["dashcam", "Dashboard camera"],
      ],
      recordName: (m) => m.defendant,
      titleNeed: ["defendant", "Enter the defendant's name first"],
      title: (m) => `TRAFFIC INFRACTION REPORT - ${m.defendant}`,
      extra(m) {
        vehicleExtra("infraction", m);
      },
      before() {
        // The driver is usually the registered owner: suggested, never over anything typed.
        if ($("infraction-registered").checked) autofill("infraction-owner", clean(text("infraction-defendant")));
        if (syncAuto("infraction")) renderCharges("infraction", true);
        syncNarrative();
      },
      after(m, ready) {
        vehicleAfter("infraction", m);
        afterCharges("infraction", m, ready);
      },
      reset() {
        $("infraction-license").value = "Valid";
        $("infraction-tint").value = "Uninspected";
        $("infraction-preset").checked = true;
        NARR.modified = false;
        NARR.applied = {};
      },
      build(m) {
        const defendant = section(
          "3. DEFENDANT INFORMATION",
          `<tr>${cell("50%", "A. FULL NAME:", esc(m.defendant))}${cell("50%", "B. LICENSE STATUS:", esc(m.license))}</tr>`,
        );
        const vehicle = vehicleRows("4. VEHICLE INFORMATION", m, true);
        const where = section("5. LOCATION OF CITATION", `<tr>${cell("50%", "A. DISTRICT:", esc(m.district))}${cell("50%", "B. STREET:", esc(m.street))}</tr>`);
        const P = "border:1px solid black;padding:.5rem;white-space:pre-wrap;margin:0";
        const narrative = block("7. NARRATIVE", `<p style="${P};min-height:150px">${esc(m.narrative)}</p>`);
        const evidence = block(
          "8. EVIDENCE",
          `<p style="${P};min-height:100px;margin:0 0 0.5rem 0"><b>A. Dashboard Camera:</b><br/>${esc(m.dashcam)}</p><p style="${P};min-height:100px"><b>B. Additional Evidence:</b><br/>${esc(m.additional)}</p>`,
        );
        return frame(
          "Traffic Citation Report",
          generalRows(m) + officerRows(m) + defendant + vehicle + where + chargeSection("6. CITATIONS", m.charges) + narrative + evidence,
        );
      },
    },
  };

  /* ---------------- Parking Ticket + Traffic Infraction Report ----------------
     Charges come from the Arrest Report's penal code (index.html, #ar-data), so the fine,
     impound and suspension for each offence number fill in by themselves. */
  const CAP = 35; // same impound / suspension cap as the Arrest Report
  const money = (n) => "$" + Number(n || 0).toLocaleString("en-US");
  const UNINSURED = "Failed to pay vehicular insurance within the time required by law on any public road.";
  // The parking ticket's own checklist. "obstruct" marks the ones 418 allows a 1 day impound for.
  const REASONS = [
    { v: UNINSURED, label: "Uninsured Vehicle" },
    { v: "Next to a fire hydrant, and/or on a firelane marked by red lines.", label: "Fire Hydrant/Firelane", obstruct: true },
    { v: "Facing opposing traffic.", label: "Facing Opposing Traffic" },
    { v: "Inside any tunnel.", label: "In Tunnel", obstruct: true },
    { v: "On any freeway.", label: "On Freeway", obstruct: true },
    { v: "On a bridge outside of the City of Los Santos.", label: "On Bridge (Outside LS)" },
    { v: "Parking a non-electric vehicle into a parking space with an electric charger.", label: "Non-EV in EV Spot" },
    { v: "In a manner that a vehicle takes up two parking spaces.", label: "Taking Two Spaces" },
    { v: "No more than 2 motorcycles may park abreast in 1 parking space.", label: "Motorcycle Parking Violation" },
    { v: "In a fashion which blocks the flow of traffic.", label: "Blocking Traffic Flow", obstruct: true },
    { v: "In a manner that obstructs a lane of traffic and prevents traffic from properly flowing.", label: "Obstructing Traffic Lane", obstruct: true },
    { v: "In a manner that obstructs an alleyway used by traffic.", label: "Obstructing Alleyway", obstruct: true },
    { v: "In a manner that obstructs a parking lot and prevents vehicles from leaving or entering.", label: "Obstructing Parking Lot", obstruct: true },
    { v: "In front of or obstructing a private driveway or an entrance or exit to a private road or path.", label: "Obstructing Driveway/Entrance", obstruct: true },
    { v: "In the immediate ambulatory parking or bay area of a hospital or clinic.", label: "Obstructing Hospital/Clinic Area", obstruct: true },
    { v: "On or within range of railroad tracks.", label: "On Railroad Tracks", obstruct: true },
    { v: "At or near a helipad or an aircraft landing zone.", label: "Obstructing Helipad/Landing Zone", obstruct: true },
    { v: "Within a marked crosswalk.", label: "In Crosswalk", obstruct: true },
    { v: "On any part of a sidewalk.", label: "On Sidewalk" },
    { v: "On any sidewalk that completely obstructs pedestrian foot traffic, or on any median.", label: "Obstructing Sidewalk/Median", obstruct: true },
    { v: "In the immediate vicinity of the Bank's entrance, including the sidewalk adjacent to the metal barriers.", label: "Obstructing Bank Entrance", obstruct: true },
  ];
  const inRanges = (id, ranges) => /^\d+$/.test(id) && ranges.some(([a, b]) => +id >= a && +id <= b);
  const ALLOW = {
    parking: (c) => c.type === "I",
    infraction: (c) => c.type === "I" && inRanges(c.id, [[401, 429], [435, 442]]),
  };
  const COMMON = ["410", "411", "412", "413", "416", "425", "426", "435", "403"];
  const CH = { parking: [], infraction: [] },
    DISMISSED = { parking: new Set(), infraction: new Set() };
  let chUid = 0;
  const offences = (c) => Object.keys(c.offence).filter((k) => c.offence[k]);
  function chargeRows(kind) {
    return CH[kind]
      .filter((r) => PENAL[r.id])
      .map((r) => {
        const c = PENAL[r.id],
          off = r.off || "1";
        return { c, off, fine: (c.fine || {})[off] || 0, impound: (c.impound || {})[off] || 0, suspension: (c.suspension || {})[off] || 0 };
      });
  }
  const chargeName = (r) => `${r.c.id}. ${r.c.charge}${r.off !== "1" ? ` (Offence #${r.off})` : ""}`;
  const chargeSection = (title, list) =>
    `<tr><td colspan="3" style="border-top:2px solid black;padding:.5rem"><div style="${H3}">${title}</div><table style="width:100%;border-collapse:collapse;border:1px solid black"><thead style="background-color:#e5e7eb"><tr><th style="${TD};font-family:Arial,sans-serif">CHARGE DESCRIPTION</th><th style="${TD};font-family:Arial,sans-serif">FINE</th></tr></thead><tbody>${list
      .map((r) => `<tr><td style="${TD}">IC ${esc(chargeName(r))}</td><td style="${TD}">${money(r.fine)}</td></tr>`)
      .join("")}</tbody></table></td></tr>`;
  const block = (title, inner) => `<tr><td colspan="3" style="border-top:2px solid black;padding:.5rem"><div style="${H3}">${title}</div>${inner}</td></tr>`;

  /* vehicle fields shared by both forms */
  function vehicleExtra(kind, m) {
    m.registered = $(`${kind}-registered`).checked;
    m.insured = $(`${kind}-insured`).checked;
    m.plate = m.plate.toUpperCase();
    if (!m.registered) m.owner = m.plate = "";
    const d = $(`${kind}-insdate`).value;
    m.insdate = d && typeof formatPickerDate === "function" ? formatPickerDate(d, "short") : "";
    if (m.insured) m.insdate = m.instime = "";
    m.charges = chargeRows(kind);
  }
  function vehicleRows(title, m, tint) {
    const na = (v) => (v ? esc(v) : "N/A"),
      exp = [m.insdate, m.instime].filter(Boolean).join(" "),
      ins = m.insured ? "Insured" : `Uninsured${exp ? ` (Expired: ${esc(exp)})` : ""}`;
    return section(
      title,
      `<tr>${cell("50%", "A. MAKE &amp; MODEL:", esc(m.model))}${cell("50%", "B. IDENTIFICATION PLATE:", na(m.plate))}</tr>` +
        `<tr>${cell("50%", "C. REGISTERED OWNER:", na(m.owner))}${cell("50%", "D. REGISTRATION:", m.registered ? "Valid" : "Invalid")}</tr>` +
        (tint
          ? `<tr>${cell("50%", "E. INSURANCE:", ins)}${cell("50%", "F. TINT LEVEL:", esc(m.tint))}</tr>`
          : `<tr><td colspan="2" style="${TD}">${lab("E. INSURANCE:")} ${ins}</td></tr>`),
    );
  }
  function vehicleAfter(kind, m) {
    $(`${kind}-reg-fields`).hidden = !m.registered;
    $(`${kind}-ins-fields`).hidden = m.insured;
  }

  /* charges that follow from the form: added once, removed again when their reason goes.
     Removing one by hand keeps it away until its reason is switched off and on again. */
  function wantedAuto(kind) {
    const w = {};
    if (kind === "parking") {
      const picked = [...document.querySelectorAll("#parking-reasons input:checked")].map((b) => REASONS[+b.dataset.reason].v);
      if (picked.includes(UNINSURED)) w.uninsured = "407";
      if (picked.some((v) => v !== UNINSURED)) w.parking = "418";
    } else {
      if (/^Level [12]$/.test($("infraction-tint").value)) w.tint = "429";
      if (!$("infraction-registered").checked) w.unregistered = "406";
      if (!$("infraction-insured").checked) w.uninsured = "407";
    }
    return w;
  }
  function syncAuto(kind) {
    const w = wantedAuto(kind),
      rows = CH[kind],
      before = rows.length;
    DISMISSED[kind].forEach((k) => {
      if (!w[k]) DISMISSED[kind].delete(k);
    });
    CH[kind] = rows.filter((r) => !r.auto || w[r.auto]);
    let changed = CH[kind].length !== before;
    Object.entries(w).forEach(([key, id]) => {
      if (DISMISSED[kind].has(key) || CH[kind].some((r) => r.auto === key || r.id === id) || !PENAL[id]) return;
      const empty = CH[kind].find((r) => !r.id);
      if (empty) Object.assign(empty, { id, off: "1", auto: key });
      else CH[kind].push({ uid: ++chUid, id, off: "1", auto: key });
      changed = true;
    });
    return changed;
  }
  function addChargeId(kind, id) {
    if (!PENAL[id]) return;
    if (CH[kind].some((r) => r.id === id)) {
      toast(`${id}. ${PENAL[id].charge} is already added`);
      return;
    }
    const empty = CH[kind].find((r) => !r.id);
    if (empty) Object.assign(empty, { id, off: "1", auto: null });
    else CH[kind].push({ uid: ++chUid, id, off: "1", auto: null });
    renderCharges(kind);
  }
  window.prAddCharge = function (kind) {
    CH[kind].push({ uid: ++chUid, id: null, off: "1", auto: null });
    renderCharges(kind);
    const last = document.querySelector(`#${kind}-charges .ar-charge:last-child .ar-cin`);
    if (last) last.focus();
  };
  window.prRemoveCharge = function (kind, uid) {
    const row = CH[kind].find((r) => r.uid === uid);
    if (row && row.auto) DISMISSED[kind].add(row.auto);
    CH[kind] = CH[kind].filter((r) => r.uid !== uid);
    renderCharges(kind);
  };
  const badge = (c) => `<span class="ar-badge ${c.type === "F" || c.type === "M" || c.type === "I" ? c.type : "x"}">${esc(c.id)}</span>`;
  function chargeRowHtml(kind, row, i) {
    const c = PENAL[row.id],
      lid = `${kind}-clb-${row.uid}`,
      off = row.off || "1",
      num = (o, k) => ((c && c[k]) || {})[off] || 0;
    return `<div class="item ar-charge" data-uid="${row.uid}">
      <div class="ih"><b>Charge #${i + 1}${row.auto ? ' <small class="pr-auto">added for you</small>' : ""}</b><button class="b" type="button" aria-label="Remove charge" onclick="prRemoveCharge('${kind}',${row.uid})">− Remove</button></div>
      <div class="ar-cgrid">
        <div class="f"><span>Charge</span>
          <div class="ar-combo"><input type="text" class="ar-cin" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${lid}" aria-label="Charge (search by name or number)" placeholder="Search by name or number" autocomplete="off" value="${c ? esc(c.id + ". " + c.charge) : ""}" /><div class="ar-combo-list" id="${lid}" role="listbox" aria-label="Charges" hidden></div></div>
          ${c && c.extra && c.extra !== "N/A" ? `<small class="ar-warn">${esc(c.extra)}</small>` : ""}
        </div>
        <div class="f"><span>Offence</span><select class="pr-off" aria-label="Offence"${c ? "" : " disabled"}>${(c ? offences(c) : ["1"]).map((k) => `<option value="${k}"${k === off ? " selected" : ""}>Offence #${k}</option>`).join("")}</select></div>
        <div class="f"><span>Fine</span><input type="text" class="pr-fine" readonly tabindex="-1" aria-label="Fine" value="${c ? money(num(c, "fine")) : ""}" /></div>
        <div class="f"><span>Impound / suspension</span><input type="text" class="pr-fine" readonly tabindex="-1" aria-label="Impound and license suspension" value="${c ? `${num(c, "impound")} / ${num(c, "suspension")} days` : ""}" /></div>
      </div>
    </div>`;
  }
  function wireChargeRow(kind, node, row) {
    const input = node.querySelector(".ar-cin"),
      list = node.querySelector(".ar-combo-list"),
      pool = () => (DATA.penal || []).filter(ALLOW[kind]);
    let active = -1;
    const current = () => (PENAL[row.id] ? PENAL[row.id].id + ". " + PENAL[row.id].charge : "");
    const items = () => [...list.querySelectorAll(".ar-opt")];
    const setOpen = (open) => {
      list.hidden = !open;
      input.setAttribute("aria-expanded", open ? "true" : "false");
      if (!open) input.removeAttribute("aria-activedescendant");
    };
    const fill = (term) => {
      const t = term.trim().toLowerCase(),
        hits = pool().filter((c) => !t || c.charge.toLowerCase().includes(t) || c.id.toLowerCase().includes(t));
      list.innerHTML = hits.length
        ? hits
            .map(
              (c, i) =>
                `<button type="button" role="option" aria-selected="false" id="${list.id}-o${i}" class="ar-opt" data-id="${esc(c.id)}"${c.definition ? ` title="${esc(c.definition.length > 320 ? c.definition.slice(0, 320) + "…" : c.definition)}"` : ""}>${badge(c)}<span class="ar-opt-name">${esc(c.charge)}</span><span class="ar-opt-meta">${esc(money((c.fine || {})["1"]))}</span></button>`,
            )
            .join("")
        : `<div class="ar-opt-none" role="option" aria-disabled="true">No charge found.</div>`;
      active = -1;
    };
    const choose = (id) => {
      if (!PENAL[id]) return;
      if (row.id !== id) Object.assign(row, { id, off: "1", auto: null });
      renderCharges(kind);
    };
    input.addEventListener("focus", () => (input.select(), fill(""), setOpen(true)));
    input.addEventListener("input", () => (fill(input.value), setOpen(true)));
    input.addEventListener("blur", () => (setOpen(false), (input.value = current())));
    input.addEventListener("keydown", (e) => {
      const o = items();
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (list.hidden) (fill(input.value), setOpen(true));
        const n = items();
        if (!n.length) return;
        active = (active + (e.key === "ArrowDown" ? 1 : -1) + n.length) % n.length;
        n.forEach((x, i) => {
          x.classList.toggle("active", i === active);
          x.setAttribute("aria-selected", i === active ? "true" : "false");
        });
        input.setAttribute("aria-activedescendant", n[active].id);
        n[active].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        e.preventDefault();
        const typed = input.value.trim().toLowerCase(),
          pick = o[active] || o.find((x) => x.dataset.id.toLowerCase() === typed) || (o.length === 1 ? o[0] : null);
        if (pick) choose(pick.dataset.id);
      } else if (e.key === "Escape") {
        setOpen(false);
        input.value = current();
        input.blur();
      }
    });
    list.addEventListener("mousedown", (e) => {
      const b = e.target.closest(".ar-opt");
      if (!b) return;
      e.preventDefault();
      choose(b.dataset.id);
    });
    node.querySelector(".pr-off").addEventListener("change", (e) => {
      row.off = e.target.value;
      renderCharges(kind);
    });
  }
  // quiet = only redraw the rows (used while the report itself is being rendered)
  function renderCharges(kind, quiet) {
    const host = $(`${kind}-charges`);
    host.innerHTML = CH[kind].map((r, i) => chargeRowHtml(kind, r, i)).join("");
    host.querySelectorAll(".ar-charge").forEach((node) =>
      wireChargeRow(kind, node, CH[kind].find((r) => String(r.uid) === node.dataset.uid)),
    );
    if (!quiet) render(kind);
  }
  function impoundInfo(kind, m) {
    let days = Math.min(CAP, m.charges.reduce((a, r) => a + r.impound, 0));
    const lines = [];
    if (kind === "parking") {
      const obstruct = m.reasons.some((v) => (REASONS.find((r) => r.v === v) || {}).obstruct);
      if (!days && obstruct) days = 1; // 418: obstructing vehicles may be impounded for 1 day
      if (obstruct) lines.push("Vehicle was obstructing the flow of traffic, see parking ticket #.");
      if (m.reasons.includes(UNINSURED)) lines.push("Vehicle was left standing without valid insurance, see parking ticket #.");
    } else {
      if (m.charges.some((r) => r.c.id === "406")) lines.push("Vehicle was operated without valid registration, see citation #.");
      if (m.charges.some((r) => r.c.id === "407")) lines.push("Vehicle was operated without valid insurance, see citation #.");
      if (!lines.length) lines.push("Vehicle impounded following a traffic citation, see citation #.");
    }
    const applies = m.charges.filter((r) => r.impound > 0).map(chargeName);
    if (applies.length) lines.push(`Impound applies to: ${applies.join("; ")}.`);
    return { days, reason: lines.join("\n") };
  }
  function afterCharges(kind, m, ready) {
    const fine = m.charges.reduce((a, r) => a + r.fine, 0),
      imp = Math.min(CAP, m.charges.reduce((a, r) => a + r.impound, 0)),
      sus = Math.min(CAP, m.charges.reduce((a, r) => a + r.suspension, 0)),
      d = (n) => `${n} ${n === 1 ? "day" : "days"}`;
    $(`${kind}-totals`).innerHTML = m.charges.length
      ? `<span>Total fine <b>${money(fine)}</b></span><span>Impound <b>${d(imp)}</b></span><span>License suspension <b>${d(sus)}</b></span>`
      : "";
    const info = impoundInfo(kind, m),
      btn = $(`${kind}-impound-btn`);
    btn.hidden = !(ready && info.days > 0);
    btn.title = `Impound: ${d(info.days)}. Opens the Impound Report with this ${KINDS[kind].label.toLowerCase()}'s details filled in.`;
  }
  window.prCreateImpound = function (kind) {
    if (typeof window.prFillImpound !== "function") return;
    const m = collect(kind),
      info = impoundInfo(kind, m);
    window.prFillImpound({
      from: KINDS[kind].label,
      date: $(`${kind}-date`).value,
      time: m.time,
      callsign: m.callsign,
      district: m.district,
      street: m.street,
      officers: m.officers,
      model: m.model,
      plate: m.plate,
      registered: m.registered,
      owner: m.owner,
      days: info.days,
      reason: info.reason,
    });
  };

  /* photographs (Parking Ticket) */
  window.prAddPhoto = function (kind, quiet) {
    const row = document.createElement("div");
    row.className = "eg";
    row.innerHTML = `<input type="text" inputmode="url" class="pr-photo" aria-label="Photograph link" placeholder="https://i.imgur.com/example.png" autocomplete="off" /><button class="b" type="button" aria-label="Remove photograph">−</button>`;
    row.querySelector("button").addEventListener("click", () => {
      row.remove();
      render(kind);
    });
    $(`${kind}-photos`).appendChild(row);
    if (!quiet) row.querySelector("input").focus();
  };

  /* narrative template (Traffic Infraction Report), same idea as the Arrest Report:
     the generated sentences are kept up to date in place, everything typed is left alone. */
  const NARR = { modified: false, applied: {} },
    NPARTS = ["open", "license", "vehicle", "cite"],
    NL = "\n\n";
  function ordinalDate(value) {
    if (!value || typeof taskListDateFromValue !== "function") return "";
    const d = taskListDateFromValue(value);
    if (Number.isNaN(d.getTime())) return "";
    const n = d.getDate(),
      suffix = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" })[n % 10] || "th";
    return `${n}${suffix} of ${d.toLocaleString("en-US", { month: "long" })}, ${d.getFullYear()}`;
  }
  function narrativeParts() {
    const o = officers("infraction")[0] || {},
      who = clean(text("infraction-defendant")),
      model = clean(text("infraction-model")),
      plate = text("infraction-plate").toUpperCase(),
      reg = $("infraction-registered").checked,
      ins = $("infraction-insured").checked,
      where = [clean(text("infraction-street")), clean(text("infraction-district"))].filter(Boolean).join(", "),
      callsign = text("infraction-callsign"),
      license = $("infraction-license").value,
      tint = $("infraction-tint").value,
      p = {};
    p.open =
      `On the ${ordinalDate($("infraction-date").value)}, I, ${[o.rank, o.name].filter(Boolean).join(" ")}${o.badge ? ` (${o.badge})` : ""} of the Los Santos County Sheriff's Department` +
      `${callsign ? ` while under the callsign ${callsign}` : ""}, conducted a traffic stop on ${model ? "a " + model : "a vehicle"}` +
      `${reg && plate ? ` bearing the identification plate ${plate}` : ""}${where ? ` on ${where}` : ""}${who ? `, driven by ${who}` : ""}.` +
      ` At approximately ${text("infraction-time").replace(":", "")} hours I witnessed the driver `;
    const name = who || "the driver";
    if (license === "No License") p.license = `A records check revealed that ${name} did not hold a valid driver's license.`;
    else if (license && license !== "Valid") p.license = `A records check revealed that ${name}'s driver's license was ${license.toLowerCase()}.`;
    const veh = [!reg && "unregistered", !ins && "uninsured"].filter(Boolean);
    const vs = [];
    if (veh.length) vs.push(`A records check revealed that the vehicle was ${veh.join(" and ")}.`);
    if (/^Level [12]$/.test(tint)) vs.push(`A tint meter inspection showed the windows to be tinted to ${tint}, which is illegal.`);
    if (vs.length) p.vehicle = vs.join(" ");
    const cites = chargeRows("infraction");
    if (cites.length) p.cite = `I informed ${name} of the reason for the stop and issued them a citation for the following: ${cites.map(chargeName).join("; ")}.`;
    return p;
  }
  function syncNarrative() {
    const preset = $("infraction-preset").checked,
      ta = $("infraction-narrative");
    $("infraction-regen").hidden = !(preset && NARR.modified);
    if (!preset) return;
    const parts = narrativeParts();
    if (!NARR.modified) {
      ta.value = NPARTS.filter((k) => parts[k]).map((k) => parts[k]).join(NL);
      NARR.applied = { ...parts };
      return;
    }
    let v = ta.value;
    NPARTS.forEach((k, idx) => {
      const old = NARR.applied[k],
        nw = parts[k];
      if (old === nw) return;
      if (old && nw) {
        if (v.includes(old)) {
          v = v.replace(old, () => nw);
          NARR.applied[k] = nw;
        }
      } else if (old && !nw) {
        v = v.includes(NL + old) ? v.replace(NL + old, "") : v.replace(old, "");
        NARR.applied[k] = undefined;
      } else if (!old && nw) {
        let at = -1;
        for (let j = idx + 1; j < NPARTS.length; j++) {
          const later = NARR.applied[NPARTS[j]];
          if (later && v.includes(later)) {
            at = v.indexOf(later);
            break;
          }
        }
        v = at >= 0 ? v.slice(0, at).replace(/\s+$/, "") + NL + nw + NL + v.slice(at) : v.replace(/\s+$/, "") + (v.trim() ? NL : "") + nw;
        NARR.applied[k] = nw;
      }
    });
    if (v !== ta.value) ta.value = v;
  }
  window.prRegenNarrative = function () {
    NARR.modified = false;
    render("infraction");
  };

  /* ---------------- form state ---------------- */
  const text = (id) => ($(id) ? $(id).value.trim() : "");
  function officers(kind) {
    return [...document.querySelectorAll(`#${kind}-officers .ar-officer`)].map((r) => ({
      rank: r.querySelector(".pr-o-rank").value.trim(),
      name: clean(r.querySelector(".pr-o-name").value),
      badge: badgeNum(r.querySelector(".pr-o-badge").value),
    }));
  }
  function collect(kind) {
    const k = KINDS[kind],
      raw = $(`${kind}-date`).value,
      m = {
        date: raw && typeof formatPickerDate === "function" ? formatPickerDate(raw, "short") : "",
        time: text(`${kind}-time`),
        callsign: text(`${kind}-callsign`),
        officers: officers(kind),
      };
    const keep = ["reason", ...(k.raw || [])];
    k.fields.forEach((f) => (m[f] = keep.includes(f) ? $(`${kind}-${f}`).value.trim() : clean(text(`${kind}-${f}`))));
    if (k.extra) k.extra(m);
    if (kind === "impound") {
      m.registered = $("impound-registered").checked;
      if (!m.registered) m.owner = m.plate = "";
    }
    return m;
  }

  /* ---------------- officers ---------------- */
  // Same rank dropdown as the Arrest Report.
  const RANKS = typeof deputyRanks !== "undefined" ? deputyRanks : [];
  // A rank handed over from another report that is not in the list is added, so it is never lost.
  function setRank(sel, v) {
    if (v && ![...sel.options].some((o) => o.value === v)) sel.add(new Option(v, v));
    sel.value = v || "";
  }
  function officerHtml(kind, first) {
    const id = (s) => (first ? ` id="${kind}-${s}"` : "");
    return `<div class="item ar-officer">
      <div class="ih"><b>${first ? "Issuing officer" : "Officer"} <small class="ar-onum"></small></b>${first ? "" : `<button class="b" type="button" aria-label="Remove officer" onclick="prRemoveOfficer('${kind}',this)">− Remove</button>`}</div>
      <div class="ar-ogrid">
        <div class="f"><span>Rank</span><select class="pr-o-rank"${id("rank")}><option value="">Select rank</option>${RANKS.map((r) => `<option>${esc(r)}</option>`).join("")}</select></div>
        <div class="f"><span>Full name</span><input type="text" class="pr-o-name"${id("name")} placeholder="Forename Surname" autocomplete="off" /></div>
        <div class="f"><span>Badge number</span><input type="text" class="pr-o-badge"${id("badge")} placeholder="e.g. 1234" autocomplete="off" /></div>
      </div>
    </div>`;
  }
  function numberOfficers(kind) {
    const rows = [...document.querySelectorAll(`#${kind}-officers .ar-officer`)];
    rows.forEach((r, i) => (r.querySelector(".ar-onum").textContent = rows.length > 1 ? `#${i + 1}` : ""));
  }
  window.prAddOfficer = function (kind) {
    const box = $(`${kind}-officers`),
      wrap = document.createElement("div");
    wrap.innerHTML = officerHtml(kind, !box.children.length);
    box.appendChild(wrap.firstElementChild);
    numberOfficers(kind);
    render(kind);
  };
  window.prRemoveOfficer = function (kind, btn) {
    btn.closest(".ar-officer").remove();
    numberOfficers(kind);
    render(kind);
  };

  /* ---------------- rendering ---------------- */
  function render(kind) {
    const k = KINDS[kind];
    if (k.before) k.before();
    const m = collect(kind);
    $(`${kind}-paper`).innerHTML = k.build(m);
    const rec = clean(k.recordName(m)).replace(/\s+/g, "_"),
      link = $(`${kind}-mdc`);
    link.href = rec ? "https://mdc.gta.world/record/" + encodeURIComponent(rec) : "https://mdc.gta.world/";
    if (kind === "impound") $("impound-reg-fields").hidden = !m.registered;
    const c = renderCheck(kind, m);
    if (k.after) k.after(m, c.ready);
  }

  /* ---------------- "Before you copy" checklist ----------------
     Same idea as the Arrest Report: every required item is listed, ticked off as it is
     filled, and clickable to jump to the box that is still empty. */
  const showErrors = {};
  // A third entry on a required item is a condition: the item is only asked for when it holds.
  const checkList = (kind, m) => [["officer", "Officer details"], ...KINDS[kind].required.filter((r) => !r[2] || r[2](m))];
  function checkStatus(kind, m) {
    const st = { officer: m.officers.length > 0 && m.officers.every((o) => o.name && o.rank && o.badge) };
    KINDS[kind].required.forEach(([f]) => (st[f] = Array.isArray(m[f]) ? m[f].length > 0 : !!m[f]));
    return st;
  }
  function checkTarget(kind, key) {
    if (key === "officer")
      return [...document.querySelectorAll(`#${kind}-officers .pr-o-rank, #${kind}-officers .pr-o-name, #${kind}-officers .pr-o-badge`)].find((n) => !n.value.trim());
    return $(`${kind}-${key}`);
  }
  function renderCheck(kind, m) {
    const st = checkStatus(kind, m),
      list = checkList(kind, m),
      ready = list.every(([k]) => st[k]);
    $(`${kind}-check`).innerHTML =
      `<b>Before you copy</b><ul>` +
      list
        .map(
          ([k, label]) =>
            `<li><button type="button" class="ar-ck${st[k] ? " ok" : ""}" data-go="${k}"><i aria-hidden="true">${st[k] ? "✓" : "○"}</i><span>${label}</span><span class="ar-sr">${st[k] ? " — done" : " — missing, press to go there"}</span></button></li>`,
        )
        .join("") +
      `</ul>`;
    const b = $(`${kind}-copy-btn`);
    b.classList.toggle("ar-disabled", !ready);
    b.setAttribute("aria-disabled", ready ? "false" : "true");
    // Empty required boxes are outlined only after a copy attempt, not while the form is still being filled.
    list.forEach(([k]) => {
      if (k === "officer")
        document.querySelectorAll(`#${kind}-officers .pr-o-rank, #${kind}-officers .pr-o-name, #${kind}-officers .pr-o-badge`).forEach((n) => n.classList.toggle("pr-bad", !!showErrors[kind] && !n.value.trim()));
      else $(`${kind}-${k}`).classList.toggle("pr-bad", !!showErrors[kind] && !st[k]);
    });
    return { st, ready, list };
  }
  window.prRender = () => Object.keys(KINDS).forEach(render);

  /* ---------------- copy / title / reset ---------------- */
  async function writeText(t) {
    try {
      await navigator.clipboard.writeText(t);
      return true;
    } catch (e) {
      const a = document.createElement("textarea");
      a.value = t;
      a.style.cssText = "position:fixed;left:-10000px;top:0";
      document.body.appendChild(a);
      a.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (err) {
        ok = false;
      }
      a.remove();
      return ok;
    }
  }
  function jumpTo(kind, key) {
    const t = checkTarget(kind, key);
    if (!t) return;
    t.scrollIntoView({ behavior: "smooth", block: "center" });
    t.focus({ preventScroll: true });
  }
  const copiedTimers = {};
  window.prCopy = async function (kind) {
    const c = renderCheck(kind, collect(kind));
    if (!c.ready) {
      showErrors[kind] = true;
      renderCheck(kind, collect(kind));
      const gaps = c.list.filter(([k]) => !c.st[k]);
      toast("Still needed: " + gaps.map((g) => g[1]).join(", "));
      jumpTo(kind, gaps[0][0]);
      return;
    }
    render(kind);
    const ok = await writeText($(`${kind}-paper`).innerHTML);
    toast(ok ? "Copied!" : "Copy failed");
    if (!ok) return;
    if (kind === "trespass") rememberProperty();
    const b = $(`${kind}-copy-btn`);
    b.textContent = "Copied ✓";
    b.classList.add("done");
    clearTimeout(copiedTimers[kind]);
    copiedTimers[kind] = setTimeout(() => {
      b.textContent = "Copy report";
      b.classList.remove("done");
    }, 2200);
  };
  window.prCopyTitle = async function (kind) {
    const m = collect(kind),
      [need, msg] = KINDS[kind].titleNeed;
    if (!m[need]) {
      toast(msg);
      return;
    }
    const t = KINDS[kind].title(m).replace(/ - $/, "");
    toast((await writeText(t)) ? "Title copied!" : "Copy failed");
  };
  window.prReset = function (kind) {
    const k = KINDS[kind];
    showErrors[kind] = false;
    k.fields.forEach((f) => {
      const el = $(`${kind}-${f}`);
      if (el) el.value = "";
    });
    if ($(`${kind}-callsign`)) $(`${kind}-callsign`).value = "";
    $(`${kind}-date`).value = taskListTodayDate();
    updateTaskListDateLabel(`${kind}-date`);
    $(`${kind}-time`).value = ukTimeNow("HH:MM");
    if (kind === "impound") {
      $("impound-registered").checked = true;
      $("impound-pp").value = "";
      $("impound-pp-wrap").hidden = true;
      $("impound-reason").dataset.ppLine = "";
      document.querySelector("[data-pp]").setAttribute("aria-expanded", "false");
    }
    if (CH[kind]) {
      ["registered", "insured"].forEach((f) => ($(`${kind}-${f}`).checked = true));
      delete $(`${kind}-owner`).dataset.prAuto;
      updateTaskListDateLabel(`${kind}-insdate`);
      CH[kind] = [];
      DISMISSED[kind].clear();
    }
    if (k.reset) k.reset();
    if (CH[kind]) renderCharges(kind, true);
    $(`${kind}-officers`).replaceChildren();
    prAddOfficer(kind);
    applyDeputyDetails();
    refreshSources(kind);
    render(kind);
  };

  /* ---------------- suggestion lists (free text is still allowed) ---------------- */
  function wireSuggest(input, getValues, label, onPick) {
    const list = input.nextElementSibling;
    list.id = input.id + "-lb";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", label);
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-controls", list.id);
    let active = -1;
    const opts = () => [...list.querySelectorAll(".ar-opt")];
    const setOpen = (open) => {
      list.hidden = !open;
      input.setAttribute("aria-expanded", open ? "true" : "false");
      if (!open) input.removeAttribute("aria-activedescendant");
    };
    const fill = () => {
      const t = input.value.trim().toLowerCase(),
        hits = getValues().filter((v) => !t || v.toLowerCase().includes(t)).slice(0, 80);
      list.innerHTML = hits.length
        ? hits.map((v, i) => `<button type="button" role="option" aria-selected="false" id="${list.id}-o${i}" class="ar-opt" data-v="${esc(v)}"><span class="ar-opt-name">${esc(v)}</span></button>`).join("")
        : `<div class="ar-opt-none" role="option" aria-disabled="true">No match. What you type will be used.</div>`;
      active = -1;
    };
    const pick = (v) => {
      input.value = v;
      setOpen(false);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      if (onPick) onPick(v);
    };
    input.addEventListener("focus", () => (fill(), setOpen(true)));
    input.addEventListener("input", () => (fill(), setOpen(true)));
    input.addEventListener("blur", () => setOpen(false));
    input.addEventListener("keydown", (e) => {
      const o = opts();
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (list.hidden) (fill(), setOpen(true));
        const n = opts();
        if (!n.length) return;
        active = (active + (e.key === "ArrowDown" ? 1 : -1) + n.length) % n.length;
        n.forEach((x, i) => {
          x.classList.toggle("active", i === active);
          x.setAttribute("aria-selected", i === active ? "true" : "false");
        });
        input.setAttribute("aria-activedescendant", n[active].id);
        n[active].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter" && !list.hidden && o[active]) {
        e.preventDefault();
        pick(o[active].dataset.v);
      } else if (e.key === "Escape") setOpen(false);
    });
    list.addEventListener("mousedown", (e) => {
      const b = e.target.closest(".ar-opt");
      if (!b) return;
      e.preventDefault();
      pick(b.dataset.v);
    });
  }

  /* ---------------- remembered properties (Trespass Notice) ----------------
     Every copied notice stores the property with its manager and phone, so picking the
     same property again fills those two fields in. Kept only in this browser. */
  const PROP_KEY = "lssd-trespass-properties";
  function savedProperties() {
    try {
      const v = JSON.parse(localStorage.getItem(PROP_KEY) || "[]");
      return Array.isArray(v) ? v.filter((p) => p && typeof p.property === "string") : [];
    } catch (e) {
      return [];
    }
  }
  function rememberProperty() {
    const m = collect("trespass");
    if (!m.property) return;
    const rest = savedProperties().filter((p) => p.property.toLowerCase() !== m.property.toLowerCase());
    try {
      localStorage.setItem(PROP_KEY, JSON.stringify([{ property: m.property, manager: m.manager, phone: m.phone }, ...rest].slice(0, 30)));
    } catch (e) {
      /* storage unavailable: the notice is still copied */
    }
  }
  // Fill only boxes that are empty or still hold the last automatic fill, so typing is never overwritten.
  function autofill(id, value) {
    const f = $(id);
    if (!f || !value) return;
    if (!f.value.trim() || f.value === f.dataset.prAuto) {
      f.value = value;
      f.dataset.prAuto = value;
    }
  }
  function applyProperty() {
    const name = text("trespass-property").toLowerCase(),
      hit = savedProperties().find((p) => p.property.toLowerCase() === name);
    if (!hit) return;
    autofill("trespass-manager", hit.manager);
    autofill("trespass-phone", hit.phone);
  }

  /* ---------------- quick fill from other forms ---------------- */
  const WORD = (s) => String(s).toLowerCase();
  // Finds the longest district / street name mentioned in a free-text location.
  function parseLocation(t) {
    const low = WORD(t),
      best = (arr) => arr.filter((v) => low.includes(WORD(v))).sort((a, b) => b.length - a.length)[0] || "";
    return { district: best(PLACES.districts), street: best(PLACES.streets) };
  }
  const setVal = (id, v) => {
    const f = $(id);
    if (f && v != null && v !== "") f.value = v;
  };
  function ageFromDob(dob) {
    const t = Date.parse(dob);
    if (!dob || Number.isNaN(t)) return "";
    const d = new Date(t), now = new Date();
    let a = now.getFullYear() - d.getFullYear();
    if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) a--;
    return a >= 0 && a < 120 ? String(a) : "";
  }
  const val = (id) => (document.getElementById(id) ? document.getElementById(id).value.trim() : "");
  const arrestName = () => clean(val("ar-suspect"));
  const citationName = () => clean(val("citation-defendant"));
  const subjectName = () => clean([val("subject-first"), val("subject-last")].filter(Boolean).join(" "));
  const SOURCES = {
    trespass: [
      {
        label: () => "Arrest Report · " + arrestName(),
        ok: () => !!arrestName(),
        run() {
          setVal("trespass-suspect", arrestName());
        },
      },
      {
        label: () => "Citation · " + citationName(),
        ok: () => !!citationName(),
        run() {
          setVal("trespass-suspect", citationName());
        },
      },
      {
        label: () => "Subject Information · " + subjectName(),
        ok: () => !!subjectName(),
        run() {
          setVal("trespass-suspect", subjectName());
          const sex = val("subject-sex").toLowerCase();
          setVal("trespass-gender", /^m/.test(sex) ? "Male" : /^f/.test(sex) ? "Female" : /non|nb|enby/.test(sex) ? "Non-binary" : "");
          setVal("trespass-race", val("subject-race"));
          setVal("trespass-age", ageFromDob(val("subject-dob")));
        },
      },
    ],
    impound: [
      {
        label: () => "Citation · " + [val("citation-model"), val("citation-plate")].filter(Boolean).join(" ") + (citationName() ? " (" + citationName() + ")" : ""),
        ok: () => !!(val("citation-model") || val("citation-plate")),
        run() {
          setVal("impound-model", val("citation-model"));
          setVal("impound-plate", val("citation-plate"));
          setVal("impound-owner", clean(val("citation-owner")));
          if (val("citation-plate") || val("citation-owner")) $("impound-registered").checked = true;
          const loc = parseLocation(val("citation-location"));
          setVal("impound-district", loc.district);
          setVal("impound-street", loc.street);
          setVal("impound-callsign", val("citation-callsign"));
          const t = val("citation-time").slice(0, 5);
          if (/^\d\d:\d\d$/.test(t)) setVal("impound-time", t);
          setVal("impound-date", val("citation-date"));
          if (!$("impound-reason").value.trim()) $("impound-reason").value = "Vehicle impounded following a traffic citation, see citation #.";
        },
      },
      {
        label: () => "Arrest Report · " + arrestName(),
        ok: () => !!arrestName(),
        run() {
          setVal("impound-district", val("ar-district"));
          setVal("impound-street", val("ar-street"));
          setVal("impound-callsign", val("ar-callsign"));
          setVal("impound-date", val("ar-date"));
          setVal("impound-time", val("ar-time"));
          // The arrested person is usually the registered owner; only a suggestion, so only fill an empty box.
          if (!val("impound-owner")) setVal("impound-owner", arrestName());
          if (!$("impound-reason").value.trim()) $("impound-reason").value = "Vehicle was used in the commission of a crime, see arrest report #.";
        },
      },
    ],
    parking: [
      {
        label: () => "Traffic Infraction Report · " + [val("infraction-model"), val("infraction-plate").toUpperCase()].filter(Boolean).join(" "),
        ok: () => !!(val("infraction-model") || val("infraction-plate")),
        run() {
          copyVehicle("infraction", "parking");
          setVal("parking-district", val("infraction-district"));
          setVal("parking-street", val("infraction-street"));
          setVal("parking-date", val("infraction-date"));
          setVal("parking-time", val("infraction-time"));
        },
      },
      {
        label: () => "Citation · " + [val("citation-model"), val("citation-plate")].filter(Boolean).join(" "),
        ok: () => !!(val("citation-model") || val("citation-plate")),
        run() {
          setVal("parking-model", val("citation-model"));
          setVal("parking-plate", val("citation-plate"));
          setVal("parking-owner", clean(val("citation-owner")));
          if (val("citation-plate") || val("citation-owner")) $("parking-registered").checked = true;
          const loc = parseLocation(val("citation-location"));
          setVal("parking-district", loc.district);
          setVal("parking-street", loc.street);
        },
      },
      {
        label: () => "Arrest Report · " + arrestName(),
        ok: () => !!arrestName(),
        run() {
          setVal("parking-district", val("ar-district"));
          setVal("parking-street", val("ar-street"));
          setVal("parking-date", val("ar-date"));
          setVal("parking-time", val("ar-time"));
        },
      },
    ],
    infraction: [
      {
        label: () => "Arrest Report · " + arrestName(),
        ok: () => !!arrestName(),
        run() {
          setVal("infraction-defendant", arrestName());
          setVal("infraction-district", val("ar-district"));
          setVal("infraction-street", val("ar-street"));
          setVal("infraction-callsign", val("ar-callsign"));
          setVal("infraction-date", val("ar-date"));
          setVal("infraction-time", val("ar-time"));
        },
      },
      {
        label: () => "Citation · " + citationName(),
        ok: () => !!citationName(),
        run() {
          setVal("infraction-defendant", citationName());
          const lic = val("citation-license");
          setVal("infraction-license", lic === "None" ? "No License" : lic);
          setVal("infraction-model", val("citation-model"));
          setVal("infraction-plate", val("citation-plate"));
          setVal("infraction-owner", clean(val("citation-owner")));
          if (val("citation-plate") || val("citation-owner")) $("infraction-registered").checked = true;
          const loc = parseLocation(val("citation-location"));
          setVal("infraction-district", loc.district);
          setVal("infraction-street", loc.street);
          setVal("infraction-callsign", val("citation-callsign"));
          const t = val("citation-time").slice(0, 5);
          if (/^\d\d:\d\d$/.test(t)) setVal("infraction-time", t);
        },
      },
      {
        label: () => "Subject Information · " + subjectName(),
        ok: () => !!subjectName(),
        run() {
          setVal("infraction-defendant", subjectName());
        },
      },
      {
        label: () => "Parking Ticket · " + [val("parking-model"), val("parking-plate").toUpperCase()].filter(Boolean).join(" "),
        ok: () => !!(val("parking-model") || val("parking-plate")),
        run() {
          copyVehicle("parking", "infraction");
          setVal("infraction-district", val("parking-district"));
          setVal("infraction-street", val("parking-street"));
        },
      },
    ],
  };
  // Vehicle details between the Parking Ticket and the Traffic Infraction Report.
  function copyVehicle(from, to) {
    ["model", "owner", "plate", "insdate", "instime"].forEach((f) => setVal(`${to}-${f}`, val(`${from}-${f}`)));
    ["registered", "insured"].forEach((f) => ($(`${to}-${f}`).checked = $(`${from}-${f}`).checked));
    updateTaskListDateLabel(`${to}-insdate`);
  }
  function refreshSources(kind) {
    const live = SOURCES[kind].filter((s) => s.ok()),
      box = $(`${kind}-sources`),
      list = $(`${kind}-sources-list`);
    list.replaceChildren();
    live.forEach((s) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "b";
      b.textContent = s.label();
      b.addEventListener("click", () => {
        s.run();
        updateTaskListDateLabel(`${kind}-date`);
        if (kind === "parking") $("parking-reasons").querySelector('[data-reason="0"]').checked = !$("parking-insured").checked;
        render(kind);
        toast("Filled in");
      });
      list.appendChild(b);
    });
    box.hidden = !live.length;
  }

  /* ---------------- Prohibited Parking (Impound Report) ----------------
     The chosen section is written into the reason. The line is tracked so choosing a
     different section replaces it instead of adding a second one. */
  function syncProhibitedParking() {
    const ta = $("impound-reason"),
      sel = $("impound-pp").value,
      prev = ta.dataset.ppLine || "",
      next = sel ? `Vehicle was found in violation of 418. Prohibited Parking; section ${sel}.` : "";
    if (prev && ta.value.includes(prev)) ta.value = ta.value.replace(prev, next).replace(/\n{2,}/g, "\n").trim();
    else if (next) ta.value = ta.value.trim() ? ta.value.replace(/\s*$/, "\n") + next : next;
    ta.dataset.ppLine = next;
    ta.dispatchEvent(new Event("input", { bubbles: true }));
  }

  /* ---------------- filled from another report ----------------
     Called by the "Create Impound Report" button on the Arrest Report, the Parking Ticket and
     the Traffic Infraction Report. It replaces the officers and the report's own fields and
     opens the form. The vehicle is only filled when the report knows it (not the Arrest Report). */
  window.prFillImpound = function (d) {
    setVal("impound-date", d.date);
    updateTaskListDateLabel("impound-date");
    setVal("impound-time", d.time);
    setVal("impound-callsign", d.callsign);
    setVal("impound-district", d.district);
    setVal("impound-street", d.street);
    setVal("impound-owner", d.owner);
    setVal("impound-duration", d.days ? String(d.days) : "");
    $("impound-registered").checked = true;
    if ("model" in d) {
      $("impound-model").value = d.model || "";
      $("impound-plate").value = d.plate || "";
      $("impound-owner").value = d.owner || "";
      $("impound-registered").checked = d.registered !== false;
    }
    $("impound-reason").value = d.reason || "";
    $("impound-reason").dataset.ppLine = "";
    $("impound-pp").value = "";
    $("impound-pp-wrap").hidden = true;
    const box = $("impound-officers");
    box.replaceChildren();
    const list = d.officers && d.officers.length ? d.officers : [{}];
    list.forEach((o) => {
      prAddOfficer("impound");
      const row = box.lastElementChild;
      setRank(row.querySelector(".pr-o-rank"), o.rank);
      row.querySelector(".pr-o-name").value = o.name || "";
      row.querySelector(".pr-o-badge").value = o.badge || "";
    });
    if (!d.officers || !d.officers.length) applyDeputyDetails();
    showErrors.impound = false;
    render("impound");
    refreshSources("impound");
    show("impound");
    toast(`Impound Report filled in from the ${d.from || "Arrest Report"}`);
  };

  /* ---------------- wiring ---------------- */
  function init() {
    if (!$("ar-data") && !PLACES.districts.length) console.warn("Arrest Report data not found; district and street suggestions are empty.");
    wireSuggest($("impound-model"), () => VEHICLES, "Vehicles");
    wireSuggest($("impound-district"), () => PLACES.districts, "Districts");
    wireSuggest($("impound-street"), () => PLACES.streets, "Streets");
    ["parking", "infraction"].forEach((kind) => {
      wireSuggest($(`${kind}-model`), () => VEHICLES, "Vehicles");
      wireSuggest($(`${kind}-district`), () => PLACES.districts, "Districts");
      wireSuggest($(`${kind}-street`), () => PLACES.streets, "Streets");
    });
    $("parking-reasons").innerHTML = REASONS.map(
      (r, i) =>
        `<label class="resp-tile"><input type="checkbox" data-reason="${i}" /><i class="mk" aria-hidden="true"></i><span class="resp-txt"><b>${esc(r.label)}</b><small>${esc(r.v)}</small></span><em class="resp-state" aria-hidden="true"></em></label>`,
    ).join("");
    // An uninsured vehicle is also a parking violation of its own: keep the two in step.
    $("parking-insured").addEventListener("change", (e) => ($("parking-reasons").querySelector('[data-reason="0"]').checked = !e.target.checked));
    prAddPhoto("parking", true);
    $("infraction-quick-list").innerHTML = COMMON.filter((id) => PENAL[id])
      .map((id) => `<button type="button" class="ar-chip" data-id="${esc(id)}" title="Add ${esc(PENAL[id].charge)}">${badge(PENAL[id])}<span>${esc(PENAL[id].charge)}</span></button>`)
      .join("");
    $("infraction-quick-list").addEventListener("click", (e) => {
      const b = e.target.closest("[data-id]");
      if (b) addChargeId("infraction", b.dataset.id);
    });
    $("infraction-narrative").addEventListener("input", () => (NARR.modified = true));
    $("infraction-preset").addEventListener("change", () => {
      if ($("infraction-preset").checked) NARR.modified = !!$("infraction-narrative").value.trim() && NARR.modified;
    });
    $("trespass-property").addEventListener("input", () => (applyProperty(), render("trespass")));

    $("impound-pp").addEventListener("change", syncProhibitedParking);
    document.querySelectorAll(".pr-chips").forEach((box) =>
      box.addEventListener("click", (e) => {
        const pp = e.target.closest("button[data-pp]");
        if (pp) {
          // Prohibited Parking needs a section first, so it opens a dropdown instead of writing text.
          const wrap = $("impound-pp-wrap");
          wrap.hidden = !wrap.hidden;
          pp.setAttribute("aria-expanded", String(!wrap.hidden));
          if (!wrap.hidden) $("impound-pp").focus();
          return;
        }
        const b = e.target.closest("button[data-v]");
        if (!b) return;
        const f = $(box.dataset.target);
        if (box.dataset.append && f.value.trim()) {
          if (!f.value.includes(b.dataset.v)) f.value = f.value.replace(/\s*$/, "\n") + b.dataset.v;
        } else f.value = b.dataset.v;
        f.dispatchEvent(new Event("input", { bubbles: true }));
        f.focus();
      }),
    );

    Object.keys(KINDS).forEach((kind) => {
      const root = $(`f-${kind}`);
      $(`${kind}-check`).addEventListener("click", (e) => {
        const b = e.target.closest("[data-go]");
        if (b) jumpTo(kind, b.dataset.go);
      });
      root.addEventListener("input", () => render(kind));
      root.addEventListener("change", () => render(kind));
      // Sources change while this form is hidden, so look again whenever it is opened.
      new MutationObserver(() => {
        if (!root.hidden) refreshSources(kind);
      }).observe(root, { attributes: true, attributeFilter: ["hidden"] });
      $(`${kind}-date`).value = taskListTodayDate();
      updateTaskListDateLabel(`${kind}-date`);
      $(`${kind}-time`).value = ukTimeNow("HH:MM");
      prAddOfficer(kind);
    });
    applyDeputyDetails();
    prRender();
  }
  init();
})();
