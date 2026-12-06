/* In-site suggest-an-edit dialog (2026-12-06, Motti).
   The floating button used to open the Google Form in a new tab. Now it
   opens this dialog on the page and submits to the SAME Google Form
   behind the scenes (a hidden-iframe POST to formResponse), so the reader
   never leaves the site and the answers keep landing in the same form.
   If this script fails to load, the button is still a plain link to the
   form, so nothing breaks.
   FIX 2026-12-06: formResponse needs DECIMAL entry IDs (entry.152223318
   etc.), not the hex IDs the prefilled link uses (entry.0912be56) — with
   hex IDs Google returns HTTP 400 and records nothing, while the iframe
   still fires its load event, so the dialog showed a false thank-you.
   The POST also needs the form's hidden fields (fbzx etc.) — verified by
   curl + the Forms API: a decimal-IDs + hidden-fields POST records (200),
   hex-IDs POSTs return 400. fbzx is the form's current token (from the
   viewform page); if the form is ever edited and submissions stop landing,
   re-check it there. */
(function () {
  var FORM_ID = "1FAIpQLSdZKlPkS8Y_Ke6xv8JYBajGoeW2xQgv-evgC43J_W0_IikjOg";
  var SUBMIT_URL = "https://docs.google.com/forms/d/e/" + FORM_ID + "/formResponse";
  var FBZX = "6480115662006858459";
  /* DECIMAL entry IDs — formResponse rejects the hex IDs. */
  var E = { page: "152223318", type: "100387856", details: "1272905516",
            name: "1112051421", email: "877516538" };
  /* The form's own option texts (Hebrew) + English labels for EN pages.
     The submitted value must be the Hebrew option text exactly. */
  var TYPES = [
    ["טעות בשם או באיות", "Name or spelling mistake"],
    ["טעות בתאריך", "Date mistake"],
    ["פרט שגוי או מיושן", "Wrong or outdated detail"],
    ["מידע חסר", "Missing information"],
    ["משהו אחר", "Something else"]
  ];
  var T = {
    he: { title: "הצע תיקון", page: "דף", type: "מה סוג התיקון?",
          details: "מה לא נכון או מה להוסיף?", detailsPh: "כתבו כאן…",
          name: "שם (לא חובה)", email: "דוא״ל (לא חובה)",
          send: "שליחה", close: "סגירה", pickType: "בחרו את סוג התיקון",
          writeDetails: "כתבו מה לא נכון או מה להוסיף",
          thanks: "תודה! ההצעה נשלחה.", thanksSub: "נבדוק אותה בהקדם." },
    en: { title: "Suggest an edit", page: "Page", type: "What kind of fix is it?",
          details: "What is wrong or what should be added?", detailsPh: "Write here…",
          name: "Name (optional)", email: "Email (optional)",
          send: "Send", close: "Close", pickType: "Choose the kind of fix",
          writeDetails: "Write what is wrong or what should be added",
          thanks: "Thank you! Your suggestion was sent.",
          thanksSub: "We will check it soon." }
  };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function init() {
    var btn = document.querySelector("a.suggest-float");
    if (!btn || document.getElementById("suggest-dialog")) return;
    var en = /Suggest/.test(btn.textContent || "");
    var t = en ? T.en : T.he;
    var lang = en ? "en" : "he";

    /* The page URL, taken from the button's prefilled form link. */
    var pageUrl = location.href;
    try {
      var m = /entry\.0912be56=([^&]*)/.exec(btn.getAttribute("href") || "");
      if (m) pageUrl = decodeURIComponent(m[1]);
    } catch (e) { /* keep location.href */ }

    var style = document.createElement("style");
    style.textContent = [
      "#suggest-overlay{position:fixed;inset:0;background:rgba(20,16,12,.55);",
      " z-index:200;display:none;align-items:flex-start;justify-content:center;",
      " padding:24px 14px;overflow-y:auto}",
      "#suggest-overlay.open{display:flex}",
      "#suggest-dialog{background:var(--panel);color:var(--ink);border:1px solid var(--line);",
      " border-radius:var(--r-lg);box-shadow:var(--shadow-lg);width:100%;max-width:520px;",
      " padding:22px;margin:auto}",
      "#suggest-dialog h2{margin:0 0 4px;font-size:1.25rem}",
      "#suggest-dialog .sg-page{color:var(--muted);font-size:.85rem;word-break:break-all;margin:0 0 14px}",
      "#suggest-dialog label{display:block;font-weight:700;margin:12px 0 4px}",
      "#suggest-dialog .sg-radios label{display:flex;gap:8px;align-items:center;font-weight:400;margin:6px 0}",
      "#suggest-dialog textarea,#suggest-dialog input[type=text],#suggest-dialog input[type=email]{",
      " width:100%;box-sizing:border-box;background:var(--bg);color:var(--ink);",
      " border:1px solid var(--line);border-radius:var(--r-sm);padding:9px 10px;font:inherit}",
      "#suggest-dialog textarea{min-height:110px;resize:vertical}",
      "#suggest-dialog .sg-err{display:none;color:#b3261e;font-size:.9rem;margin:8px 0 0}",
      "#suggest-dialog .sg-actions{display:flex;gap:10px;margin-top:18px}",
      "#suggest-dialog .sg-send{background:var(--accent);color:#fff;border:0;border-radius:var(--r-md);",
      " padding:10px 22px;font:inherit;font-weight:700;cursor:pointer}",
      "html[data-theme=\"dark\"] #suggest-dialog .sg-send{color:#10160f}",
      "#suggest-dialog .sg-closebtn{background:var(--soft);color:var(--ink);border:1px solid var(--line);",
      " border-radius:var(--r-md);padding:10px 16px;font:inherit;cursor:pointer}",
      "#suggest-dialog .sg-x{float:inline-end;background:none;border:0;color:var(--muted);",
      " font-size:1.4rem;cursor:pointer;line-height:1;padding:2px 6px}",
      "#suggest-dialog .sg-thanks{font-size:1.1rem;font-weight:700;margin:10px 0 4px}",
      "#suggest-dialog .sg-thanks-sub{color:var(--muted);margin:0 0 6px}"
    ].join("\n");
    document.head.appendChild(style);

    var overlay = el("div", null, null);
    overlay.id = "suggest-overlay";
    var dlg = el("div", null, null);
    dlg.id = "suggest-dialog";
    dlg.setAttribute("dir", en ? "ltr" : "rtl");
    dlg.setAttribute("role", "dialog");
    dlg.setAttribute("aria-label", t.title);
    var x = el("button", "sg-x", "✕");
    x.type = "button";
    x.setAttribute("aria-label", t.close);
    dlg.appendChild(x);
    dlg.appendChild(el("h2", null, t.title));
    dlg.appendChild(el("p", "sg-page", t.page + ": " + pageUrl));

    var form = document.createElement("form");
    form.noValidate = true;
    var typeLab = el("label", null, t.type);
    form.appendChild(typeLab);
    var radios = el("div", "sg-radios", null);
    TYPES.forEach(function (pair, i) {
      var lab = el("label", null, null);
      var r = document.createElement("input");
      r.type = "radio"; r.name = "sg-type"; r.value = pair[0];
      lab.appendChild(r);
      lab.appendChild(document.createTextNode(" " + (en ? pair[1] : pair[0])));
      radios.appendChild(lab);
    });
    form.appendChild(radios);
    var errType = el("p", "sg-err", t.pickType);
    form.appendChild(errType);

    form.appendChild(el("label", null, t.details));
    var details = document.createElement("textarea");
    details.name = "sg-details"; details.required = true;
    details.placeholder = t.detailsPh;
    form.appendChild(details);
    var errDet = el("p", "sg-err", t.writeDetails);
    form.appendChild(errDet);

    form.appendChild(el("label", null, t.name));
    var name = document.createElement("input");
    name.type = "text"; name.name = "sg-name";
    form.appendChild(name);
    form.appendChild(el("label", null, t.email));
    var email = document.createElement("input");
    email.type = "email"; email.name = "sg-email";
    form.appendChild(email);

    var actions = el("div", "sg-actions", null);
    var send = el("button", "sg-send", t.send);
    send.type = "submit";
    var closeBtn = el("button", "sg-closebtn", t.close);
    closeBtn.type = "button";
    actions.appendChild(send);
    actions.appendChild(closeBtn);
    form.appendChild(actions);
    dlg.appendChild(form);

    var thanks = el("div", null, null);
    thanks.style.display = "none";
    thanks.appendChild(el("p", "sg-thanks", t.thanks));
    thanks.appendChild(el("p", "sg-thanks-sub", t.thanksSub));
    var thanksClose = el("button", "sg-closebtn", t.close);
    thanksClose.type = "button";
    thanks.appendChild(thanksClose);
    dlg.appendChild(thanks);

    overlay.appendChild(dlg);
    document.body.appendChild(overlay);

    var iframe = document.createElement("iframe");
    iframe.name = "suggest-hidden";
    iframe.style.display = "none";
    document.body.appendChild(iframe);
    var submitted = false;
    iframe.addEventListener("load", function () {
      if (!submitted) return;
      submitted = false;
      form.style.display = "none";
      thanks.style.display = "block";
    });

    function open() { overlay.classList.add("open"); details.focus(); }
    function close() { overlay.classList.remove("open"); }
    btn.addEventListener("click", function (ev) { ev.preventDefault(); open(); });
    x.addEventListener("click", close);
    closeBtn.addEventListener("click", close);
    thanksClose.addEventListener("click", close);
    overlay.addEventListener("click", function (ev) { if (ev.target === overlay) close(); });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && overlay.classList.contains("open")) close();
    });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var typeVal = "";
      var rs = form.querySelectorAll('input[name="sg-type"]');
      for (var i = 0; i < rs.length; i++) if (rs[i].checked) typeVal = rs[i].value;
      var bad = false;
      errType.style.display = typeVal ? "none" : "block";
      if (!typeVal) bad = true;
      errDet.style.display = details.value.trim() ? "none" : "block";
      if (!details.value.trim()) bad = true;
      if (bad) return;
      var gf = document.createElement("form");
      gf.method = "POST"; gf.action = SUBMIT_URL; gf.target = "suggest-hidden";
      function add(entry, val) {
        var inp = document.createElement("input");
        inp.type = "hidden"; inp.name = "entry." + entry; inp.value = val;
        gf.appendChild(inp);
      }
      function addRaw(name, val) {
        var inp = document.createElement("input");
        inp.type = "hidden"; inp.name = name; inp.value = val;
        gf.appendChild(inp);
      }
      add(E.page, pageUrl);
      add(E.type, typeVal);
      add(E.details, details.value.trim());
      add(E.name, name.value.trim());
      add(E.email, email.value.trim());
      /* Hidden fields the real form sends — without them Google 400s. */
      add("100387856_sentinel", "");
      addRaw("fvv", "1");
      addRaw("partialResponse", "[null,null,\"" + FBZX + "\"]");
      addRaw("pageHistory", "0");
      addRaw("fbzx", FBZX);
      addRaw("submissionTimestamp", "-1");
      document.body.appendChild(gf);
      submitted = true;
      gf.submit();
      document.body.removeChild(gf);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
