// Cross-device sync for the study drills. A drill keeps working from localStorage (offline, signed out); when
// the user is signed in to Subtitle Decks, its progress is also saved to /api/drills/state/<key> and merged
// with what other devices saved, item by item (the record answered more times wins; lists of unlocked ids are
// united). The same merge runs on the server (app/services/drill_sync.py), so the two always agree.
//
//   var sync = DrillSync.attach({
//     key: "patterns",                     // the drill's key on the server
//     get: function () { return state; },  // the state to save
//     set: function (merged) { ... },      // adopt a merged state (on open, and on coming back to the tab)
//   });
//   sync.changed();   // after every local save
//   sync.reset();     // after a deliberate reset: overwrite the server copy instead of merging into it
(function () {
  "use strict";

  function isRecord(v) { return v && typeof v === "object" && !Array.isArray(v) && typeof v.seen === "number"; }
  function isDict(v) { return v && typeof v === "object" && !Array.isArray(v); }

  /** The same merge as the server's: see app/services/drill_sync.py. */
  function merge(stored, incoming) {
    if (isRecord(stored) && isRecord(incoming)) return stored.seen > incoming.seen ? stored : incoming;
    if (isDict(stored) && isDict(incoming)) {
      var out = {};
      Object.keys(stored).forEach(function (k) { out[k] = stored[k]; });
      Object.keys(incoming).forEach(function (k) { out[k] = k in stored ? merge(stored[k], incoming[k]) : incoming[k]; });
      return out;
    }
    if (Array.isArray(stored) && Array.isArray(incoming)) {
      var list = stored.slice();
      incoming.forEach(function (x) { if (list.indexOf(x) < 0) list.push(x); });
      return list;
    }
    return incoming === undefined ? stored : incoming;
  }

  function request(method, url, body) {
    return fetch(url, {
      method: method,
      credentials: "same-origin",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    }).then(function (r) {
      if (!r.ok) { var e = new Error(r.status); e.status = r.status; throw e; }
      return r.json();
    });
  }

  function badge() {
    var el = document.getElementById("sync-status");
    if (el) return el;
    el = document.createElement("a");
    el.id = "sync-status";
    el.className = "sync-status";
    el.href = "/drills";
    (document.querySelector("header") || document.body).appendChild(el);
    return el;
  }

  function attach(opts) {
    var signedIn = false, timer = null, pending = false, busy = false;
    var url = "/api/drills/state/" + encodeURIComponent(opts.key);

    function show(text, kind) {
      var el = badge();
      el.textContent = text;
      el.dataset.kind = kind;
      el.title = kind === "off" ? "Sign in on subtitledecks.com to keep your progress on every device" : "";
      if (kind === "off") el.href = "/auth/google?next=" + encodeURIComponent(location.pathname);
      else el.href = "/drills";
    }

    function push() {
      if (!signedIn) return;
      if (busy) { pending = true; return; }
      busy = true; pending = false;
      request("PUT", url, { state: opts.get(), mode: "merge" })
        .then(function () { show("✓ Synced", "ok"); })
        .catch(function (e) { onError(e); pending = true; })
        .then(function () { busy = false; if (pending && navigator.onLine !== false) schedule(); });
    }
    function schedule() { clearTimeout(timer); timer = setTimeout(push, 1500); }

    function onError(e) {
      if (e && e.status === 401) { signedIn = false; show("Sign in to sync", "off"); }
      else show("Offline: will sync later", "wait");
    }

    /** Fetch the server copy, merge it into the local one, adopt the result, and save it back. */
    function pull() {
      return request("GET", url).then(function (r) {
        var merged = r.state ? merge(opts.get(), r.state) : opts.get();
        if (r.state) opts.set(merged);
        signedIn = true;
        return request("PUT", url, { state: merged, mode: "merge" });
      }).then(function () { show("✓ Synced", "ok"); }).catch(onError);
    }

    show("…", "wait");
    request("GET", "/api/drills/me").then(function (me) {
      if (!me.signed_in) { show("Sign in to sync", "off"); return; }
      signedIn = true;
      return pull();
    }).catch(function () { show("Offline: progress saved on this device", "wait"); });

    document.addEventListener("visibilitychange", function () {
      if (!signedIn) return;
      if (document.visibilityState === "visible") pull(); // practised on another device meanwhile
      else if (pending || timer) { clearTimeout(timer); push(); }
    });
    window.addEventListener("online", function () { if (signedIn) push(); });

    return {
      changed: function () { if (signedIn) { pending = true; schedule(); } },
      reset: function () {
        if (!signedIn) return Promise.resolve();
        clearTimeout(timer);
        return request("PUT", url, { state: opts.get(), mode: "replace" }).then(function () { show("✓ Synced", "ok"); }, onError);
      },
      merge: merge,
    };
  }

  window.DrillSync = { attach: attach, merge: merge };
})();
