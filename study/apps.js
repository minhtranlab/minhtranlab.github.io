// Apps on the student portal (https://minhtranlab.github.io/study/).
// One line per app, in the order they appear on the screen.
//   name : text under the icon
//   url  : where the icon goes (opens in the same tab)
//   icon : picture file in study/icons/
//   soon : true = dimmed with a "Soon" badge, not tappable.
// When SAT Verbal goes live: give it its url and delete `soon: true`.
window.APPS = [
  { name: "Math Gym",           url: "/math/",          icon: "icons/math-gym.svg" },
  { name: "SAT Math Lib",       url: "/satmath/",       icon: "icons/sat-math-lib.svg" },
  { name: "Test Zone",          url: "/testzone/",      icon: "icons/test-zone.svg" },
  { name: "Math illustrations", url: "/illustrations/", icon: "icons/illustrations.svg" },
  { name: "SAT Vocab Practice", url: "/sat-vocab/",     icon: "icons/sat-vocab.svg" },
  { name: "SAT Verbal",         url: "",                icon: "icons/sat-verbal.svg", soon: true }
];
