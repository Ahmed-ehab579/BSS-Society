// Homepage intro (css/logo-intro.css): the logo opens like a book, its name appears, and it travels to its place
// in the header while the page arrives. About 3 seconds.
// - Plays when the homepage is opened or refreshed, not when coming back to it from another page of the site.
//   (Not "once per visit": phones keep tabs open for weeks, so it would almost never be seen again.)
//   index.html?intro always plays it, for review.
// - A refresh starts the page again from the top, wherever the reader was, so the intro always plays.
// - A click, tap, key or scroll hurries it to the end; nothing is blocked while it plays.
// - Never with reduced motion. If anything goes wrong, the page simply shows.
// Load it in <head> without defer, so the page does not flash before the logo.
(function () {
  const root = document.documentElement;
  const PAGE = "M0 235C0 182 12.5 143 40 154C168 205.5 346 345 413 489C421.19 506.42 426.52 524.21 430 542.44C433.48 524.21 438.81 506.42 447 489C514 345 692 205.5 820 154C847.5 143 860 182 860 235L860 346Q860 347.29 859.51 348.49Q859.01 349.68 858.1 350.6Q857.18 351.51 855.99 352.01Q854.79 352.5 853.5 352.5Q852.21 352.5 851.01 352.01Q849.82 351.51 848.9 350.6Q847.99 349.68 847.49 348.49Q847 347.29 847 346L847 235Q847 195.36 838.4 175.71Q835.01 167.95 831.3 165.79Q828.96 164.43 824.85 166.06L824.83 166.07Q777.31 185.19 724.08 218.81Q669.42 253.34 619.11 296.66Q565.82 342.55 525.58 391.41Q482.28 444 458.77 494.53Q443.96 526.03 439.36 567.92Q436.5 593.96 436.5 650L436.5 1030Q436.5 1035.8 437.27 1040L435.84 1040C433.05 1059.42 421.29 1068.83 398 1061.5C370 1052 335 1033 303 1013C182 936 0 790 0 630L0 235Z";
  const LEAVES = ["M394 164C344 103 271 37 187 0C186 17 185.5 35 186 52C228 72 292 117 345 167C403 222 428 260 435 283C435 250 421 197 394 164Z", "M407 297C352 203 205 108 106 48C103 64 103 88 104 110C205 180 306 248 381 337C412 372 419 395 424 419C427 394 432 340 407 297Z"];
  const OUT = "cubic-bezier(.22,1,.36,1)";
  const IN_OUT = "cubic-bezier(.76,0,.24,1)";
  const SOFT = "cubic-bezier(.45,0,.15,1)";

  const review = new URLSearchParams(location.search).has("intro");
  let inside = false;
  try { inside = new URL(document.referrer).origin === location.origin; } catch (error) { /* no referrer */ }
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !Element.prototype.animate) return;
  const entry = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
  const how = entry ? entry.type : "navigate";   // navigate, reload or back_forward
  const reload = how === "reload";
  if (location.hash && !reload) return;   // a link to a section goes straight there
  if (!review && (how === "back_forward" || (inside && !reload))) return;

  // A refresh would bring back the old scroll position, or jump to the #section, and skip the intro.
  // Safari obeys scrollRestoration here; Chrome has already chosen the old position, so the page is put
  // back at the top while it loads, unless the visitor scrolls.
  let holding = reload;
  const toTop = () => { if (holding && window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" }); };
  if (reload) {
    if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
    history.scrollRestoration = "manual";
    window.addEventListener("pagehide", () => { history.scrollRestoration = "auto"; });   // for the back button
    const release = () => { holding = false; window.removeEventListener("scroll", toTop); };
    window.addEventListener("scroll", toTop, { passive: true });
    ["pointerdown", "keydown", "wheel", "touchmove"].forEach((name) => window.addEventListener(name, release, { once: true, passive: true }));
    window.addEventListener("load", () => setTimeout(release, 400), { once: true });
  }

  root.classList.add("intro-on", "intro-played");
  const show = () => root.classList.remove("intro-on");
  const safety = setTimeout(show, 6000);

  function play() {
    const brand = document.querySelector(".site-header .brand");
    const hero = document.querySelector(".hero");
    toTop();
    if (!brand || !hero || window.scrollY > 0) { clearTimeout(safety); show(); return; }

    const vw = root.clientWidth;
    const vh = window.innerHeight;
    const box = brand.getBoundingClientRect();
    const media = hero.querySelector(".hero__media");
    const size = vw < 768 ? 1.95 : 2.9;
    const animations = [];
    const move = (el, frames, delay, duration, easing = OUT) => {
      if (el) animations.push(el.animate(frames, { delay, duration, easing, fill: "both" }));
    };
    const arrive = (el, delay, y, duration = 900) =>
      move(el, [{ opacity: 0, translate: `0 ${y}px` }, { opacity: 1, translate: "0 0" }], delay, duration);

    const half = (side, x) => `<svg class="intro-logo__page" data-side="${side}" viewBox="0 0 860 1064"><clipPath id="intro-${side}"><rect x="${x}" width="444" height="1064"/></clipPath><path clip-path="url(#intro-${side})" d="${PAGE}"/></svg>`;
    const logo = document.createElement("div");
    logo.className = "intro-logo";
    logo.setAttribute("aria-hidden", "true");
    logo.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`;
    logo.innerHTML = `<svg class="intro-logo__leaves" viewBox="0 0 860 1064">${LEAVES.map((d) => `<path d="${d}"/>`).join("")}</svg>
      ${half("right", 433)}${half("left", -10)}
      <span class="brand__wordmark"><span class="brand__line brand__line--1"><span>Best Speech</span></span><span class="brand__line brand__line--2"><span>Society</span></span></span>`;
    document.body.append(logo);

    // The logo: the symbol alone in the middle, then the whole logo, then its place in the header
    const at = (x) => `translate(${x}px,${vh / 2 - (box.height * size) / 2 - box.top}px) scale(${size})`;
    const alone = at(vw / 2 - 21.6 * size - box.left);
    const whole = at(vw / 2 - (box.width * size) / 2 - box.left);
    move(logo, [
      { transform: alone },
      { transform: alone, offset: 0.31, easing: SOFT },
      { transform: whole, offset: 0.55 },
      { transform: whole, offset: 0.66, easing: IN_OUT },
      { transform: "none" },
    ], 0, 2700, "linear");
    [["left", 88], ["right", -88]].forEach(([side, angle]) => {
      const page = logo.querySelector(`[data-side="${side}"]`);
      move(page, [{ transform: `rotateY(${angle}deg)` }, { transform: "rotateY(0)" }], 150, 950);
      move(page, [{ opacity: 0 }, { opacity: 1 }], 120, 160, "linear");
    });
    logo.querySelectorAll(".intro-logo__leaves path").forEach((leaf, i) => {
      move(leaf, [{ transform: "rotate(62deg)", opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: "rotate(0)", opacity: 1 }], 620 + (1 - i) * 130, 850);
    });
    logo.querySelectorAll(".brand__line span").forEach((line, i) => {
      move(line, [{ transform: "translateY(110%)" }, { transform: "none" }], 1050 + i * 110, 700);
    });

    // The page around it
    const top = document.querySelectorAll(".site-header .site-nav, .site-header__inner > button, .site-header__inner > .site-nav__cta--bar");
    [...top].filter((el) => el.offsetWidth && getComputedStyle(el).visibility !== "hidden")
      .forEach((el, i) => arrive(el, 2110 + i * 50, -12, 700));
    arrive(hero.querySelector(".hero__heading"), 2130, 34);
    arrive(hero.querySelector(".hero__text"), 2250, 26);
    arrive(hero.querySelector(".hero__actions"), 2370, 26);
    if (media) {
      const below = Math.max(0, vh - media.getBoundingClientRect().top) + 40;
      move(media, [{ opacity: 1, transform: `translateY(${below}px)` }, { opacity: 1, transform: "none" }], 1950, 1250);
    }
    document.querySelectorAll("main > :not(.hero)").forEach((el) => move(el, [{ opacity: 0 }, { opacity: 1 }], 2400, 700, "ease-out"));

    const hurry = (event) => {
      if (event.type === "scroll" && holding) return;   // the browser's own scrolling, not the visitor's
      animations.forEach((animation) => animation.updatePlaybackRate(6));
    };
    const events = ["pointerdown", "keydown", "wheel", "touchmove", "scroll"];
    events.forEach((name) => window.addEventListener(name, hurry, { passive: true }));

    Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      clearTimeout(safety);
      events.forEach((name) => window.removeEventListener(name, hurry));
      show();
      logo.remove();
      animations.forEach((animation) => animation.cancel());
    });
  }

  // The name needs its font, but the intro never waits long for it
  function ready() {
    const font = document.fonts ? document.fonts.load("500 16px Manrope").catch(() => {}) : null;
    Promise.race([font, new Promise((resolve) => setTimeout(resolve, 900))]).then(play).catch(show);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready, { once: true });
  else ready();
})();
