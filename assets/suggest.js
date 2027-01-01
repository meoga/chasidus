/* In-site suggest-an-edit dialog (2026-12-06).
   The floating button opens this dialog on the page. Since 2026-12-16
   submissions POST to Web3Forms, which emails them to the
   Muse mailbox (mordchelazer@muse.ai). Before that they went to a Google Form behind
   the scenes (hidden-iframe formResponse POST); the button's href still
   points at that form, so if this script fails to load the reader lands
   on the Google Form and nothing breaks.
   The Web3Forms access key is public by design — it sits in the page
   source of every form that uses the service. The thanks message shows
   only after Web3Forms confirms success; on failure the reader sees an
   error and can retry (no false thank-you). */
(function () {
  var ACCESS_KEY = "e73d70dd-ae94-4aeb-8bd5-dfe3905c24e4";
  var SUBMIT_URL = "https://api.web3forms.com/submit";
  var T = {
    he: { title: "הצע תיקון", page: "דף",
          details: "מה לא נכון או מה להוסיף?", detailsPh: "כתבו כאן…",
          sources: "מקורות",
          sourcesPh: "ספר, מאמר, אתר, עמוד…",
          name: "שם", email: "דוא״ל",
          emailHint: "מומלץ להשאיר כתובת דוא״ל — כדי שנוכל לשאול שאלה אם צריך, ולעדכן אתכם כשהתיקון יעלה לאוויר. לא חובה, והכתובת לא תפורסם.",
          send: "שליחה", sending: "שולח…", close: "סגירה",
          writeDetails: "כתבו מה לא נכון או מה להוסיף",
          badEmail: "כתובת הדוא״ל אינה שלמה — בדקו אותה, או השאירו את השדה ריק.",
          sendFailed: "השליחה נכשלה. נסו שוב בעוד רגע.",
          thanks: "תודה! ההצעה נשלחה.", thanksSub: "נבדוק אותה בהקדם." },
    en: { title: "Suggest an edit", page: "Page",
          details: "What is wrong or what should be added?", detailsPh: "Write here…",
          sources: "Sources",
          sourcesPh: "Book, article, website, page…",
          name: "Name", email: "Email",
          emailHint: "Leaving an email address is recommended — so we can ask a question if needed, and let you know when the fix goes live. Not required, and the address will not be published.",
          send: "Send", sending: "Sending…", close: "Close",
          writeDetails: "Write what is wrong or what should be added",
          badEmail: "That email address looks incomplete — check it, or leave the field empty.",
          sendFailed: "Sending failed. Please try again in a moment.",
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
    var rawLabel = (btn.textContent || "").replace(/^[\s\u270E\u270F\uFE0F]+/, "").trim();
    if (rawLabel) {
      btn.textContent = "";
      var svgNS = "http://www.w3.org/2000/svg";
      var icon = document.createElementNS(svgNS, "svg");
      icon.setAttribute("class", "sg-icon");
      icon.setAttribute("viewBox", "0 0 24 24");
      icon.setAttribute("width", "15");
      icon.setAttribute("height", "15");
      icon.setAttribute("fill", "none");
      icon.setAttribute("stroke", "currentColor");
      icon.setAttribute("stroke-width", "2");
      icon.setAttribute("stroke-linecap", "round");
      icon.setAttribute("stroke-linejoin", "round");
      icon.setAttribute("aria-hidden", "true");
      var p1 = document.createElementNS(svgNS, "path");
      p1.setAttribute("d", "M12 20h9");
      var p2 = document.createElementNS(svgNS, "path");
      p2.setAttribute("d", "M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z");
      icon.appendChild(p1);
      icon.appendChild(p2);
      btn.appendChild(icon);
      btn.appendChild(document.createTextNode(rawLabel));
    }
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
      "#suggest-dialog textarea,#suggest-dialog input[type=text],#suggest-dialog input[type=email]{",
      " width:100%;box-sizing:border-box;background:var(--bg);color:var(--ink);",
      " border:1px solid var(--line);border-radius:var(--r-sm);padding:9px 10px;font:inherit}",
      "#suggest-dialog textarea{min-height:110px;resize:vertical}",
      "#suggest-dialog .sg-hint{color:var(--muted);font-size:.85rem;margin:4px 0 0}",
      "#suggest-dialog .sg-err{display:none;color:#b3261e;font-size:.9rem;margin:8px 0 0}",
      "#suggest-dialog .sg-actions{display:flex;gap:10px;margin-top:18px}",
      "#suggest-dialog .sg-send{background:var(--accent);color:#fff;border:0;border-radius:var(--r-md);",
      " padding:10px 22px;font:inherit;font-weight:700;cursor:pointer}",
      "#suggest-dialog .sg-send:disabled{opacity:.6;cursor:wait}",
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

    form.appendChild(el("label", null, t.details));
    var details = document.createElement("textarea");
    details.name = "sg-details"; details.required = true;
    details.placeholder = t.detailsPh;
    form.appendChild(details);
    var errDet = el("p", "sg-err", t.writeDetails);
    form.appendChild(errDet);

    form.appendChild(el("label", null, t.sources));
    var sources = document.createElement("textarea");
    sources.name = "sg-sources";
    sources.placeholder = t.sourcesPh;
    sources.style.minHeight = "64px";
    form.appendChild(sources);

    form.appendChild(el("label", null, t.name));
    var name = document.createElement("input");
    name.type = "text"; name.name = "sg-name";
    form.appendChild(name);
    form.appendChild(el("label", null, t.email));
    var email = document.createElement("input");
    email.type = "email"; email.name = "sg-email";
    form.appendChild(email);
    form.appendChild(el("p", "sg-hint", t.emailHint));
    var errEmail = el("p", "sg-err", t.badEmail);
    form.appendChild(errEmail);

    var errSend = el("p", "sg-err", t.sendFailed);
    form.appendChild(errSend);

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

    function open(prefill) {
      if (prefill) {
        /* שאלות פתוחות (2026-12-22): a per-question "send a source"
           link opens this dialog with the question already quoted,
           so the reader only has to add the source. */
        form.style.display = "";
        thanks.style.display = "none";
        send.disabled = false;
        send.textContent = t.send;
        details.value = (en ? "About the open question: "
                            : "בנוגע לשאלה הפתוחה: ") + prefill + "\n" +
                        (en ? "The source: " : "המקור: ");
      }
      overlay.classList.add("open");
      (prefill ? sources : details).focus();
    }
    function close() { overlay.classList.remove("open"); }
    btn.addEventListener("click", function (ev) { ev.preventDefault(); open(); });
    document.querySelectorAll("a.oq-send").forEach(function (a) {
      a.addEventListener("click", function (ev) {
        ev.preventDefault();
        open(a.getAttribute("data-q") || "");
      });
    });
    x.addEventListener("click", close);
    closeBtn.addEventListener("click", close);
    thanksClose.addEventListener("click", close);
    overlay.addEventListener("click", function (ev) { if (ev.target === overlay) close(); });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && overlay.classList.contains("open")) close();
    });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      errDet.style.display = details.value.trim() ? "none" : "block";
      if (!details.value.trim()) return;
      var em = email.value.trim();
      var emailOk = !em || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em);
      errEmail.style.display = emailOk ? "none" : "block";
      if (!emailOk) { email.focus(); return; }
      errSend.style.display = "none";
      send.disabled = true;
      send.textContent = t.sending;
      var payload = {
        access_key: ACCESS_KEY,
        subject: "הצע תיקון: " + pageUrl,
        from_name: name.value.trim() || "אנציקלופדיה חסידית",
        "דף": pageUrl,
        "פרטי התיקון": details.value.trim(),
        "מקורות": sources.value.trim(),
        "שם": name.value.trim(),
        "דוא״ל": email.value.trim()
      };
      if (email.value.trim()) payload.replyto = email.value.trim();
      fetch(SUBMIT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json",
                   "Accept": "application/json" },
        body: JSON.stringify(payload)
      }).then(function (r) { return r.json(); })
        .then(function (res) {
          if (res && res.success) {
            form.style.display = "none";
            thanks.style.display = "block";
          } else {
            throw new Error("web3forms rejected the submission");
          }
        })
        .catch(function () {
          send.disabled = false;
          send.textContent = t.send;
          errSend.style.display = "block";
        });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
