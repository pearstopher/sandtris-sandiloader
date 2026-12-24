"use strict";
// Mute choice, remembered in localStorage (#46). Pure functions so they can be unit tested in Node.
(function (root) {
  var KEY = "sandtris-muted";

  function load(storage) {
    try { return storage.getItem(KEY) === "1"; } catch (e) { return false; }
  }

  function save(storage, muted) {
    try { storage.setItem(KEY, muted ? "1" : "0"); } catch (e) { /* storage unavailable: choice just isn't kept */ }
  }

  /** The master volume to set: 0 when muted, 1 otherwise (the sliders' own volumes stay as they were). */
  function masterVolume(muted) { return muted ? 0 : 1; }

  var api = { KEY: KEY, load: load, save: save, masterVolume: masterVolume };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Mute = api;
})(typeof window !== "undefined" ? window : this);
