/*
 * Disclosure behaviour for the collapsible supplementary subsections.
 *
 * The <details> elements toggle on their own — this only handles the cases
 * where something outside them should expand them: the hero's "Supplementary"
 * button, and any link or page load whose hash points into a collapsed
 * subsection. Without this, following #search would scroll to a closed
 * subsection and appear to do nothing.
 */

(function () {
  "use strict";

  const SUBSECTION_IDS = ["hdr", "search"];

  const subsections = () =>
    SUBSECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean);

  const expandAll = () => subsections().forEach((d) => { d.open = true; });

  /* Opens whatever the hash points at, and reports the element to scroll to. */
  function expandForHash(hash) {
    const id = (hash || "").replace(/^#/, "");
    if (!id) return null;
    if (id === "supplementary") {
      expandAll();
      return document.getElementById(id);
    }
    const target = document.getElementById(id);
    if (!target) return null;
    /* A hash may point at the subsection itself or at something inside it. */
    const owner = target.closest("details");
    if (owner) owner.open = true;
    return target;
  }

  /* Expanding changes the page height, so scroll only after layout settles —
   * otherwise the browser lands at the pre-expansion offset. */
  function revealThenScroll(target, smooth) {
    if (!target) return;
    requestAnimationFrame(() => {
      target.scrollIntoView({
        behavior: smooth ? "smooth" : "auto",
        block: "start",
      });
    });
  }

  function init() {
    document.querySelectorAll("[data-supp-link]").forEach((link) => {
      link.addEventListener("click", (ev) => {
        ev.preventDefault();
        expandAll();
        revealThenScroll(document.getElementById("supplementary"), true);
        if (history.replaceState) history.replaceState(null, "", "#supplementary");
      });
    });

    /* Deep links: on load and on later hash changes. */
    if (location.hash) revealThenScroll(expandForHash(location.hash), false);
    window.addEventListener("hashchange", () => {
      revealThenScroll(expandForHash(location.hash), false);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
