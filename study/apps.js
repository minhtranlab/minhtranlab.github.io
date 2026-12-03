// Apps on the student portal (https://minhtranlab.github.io/study/).
// One line per app. Rows follow `group`, in the order each group first appears;
// apps inside a row keep the order of the lines below.
//   group : row label ("SAT", "Math", "Tests" …). A new label = a new row.
//   name  : text under the icon
//   url   : where the icon goes (opens in the same tab)
//   icon  : picture file in study/icons/
//   soon  : true = dimmed with a "Soon" badge, not tappable (leave out when live).
window.APPS = [
  { group: "SAT",   name: "SAT Math",           url: "/satmath/",       icon: "icons/sat-math-lib.svg" },
  { group: "SAT",   name: "SAT Verbal",         url: "/satverbal/",     icon: "icons/sat-verbal.svg" },
  { group: "SAT",   name: "SAT Vocab",          url: "/sat-vocab/",     icon: "icons/sat-vocab.svg" },
  { group: "Math",  name: "Math Gym",           url: "/math/",          icon: "icons/math-gym.svg" },
  { group: "Math",  name: "Math illustrations", url: "/illustrations/", icon: "icons/illustrations.svg" },
  { group: "Tests", name: "Test Zone",          url: "/testzone/",      icon: "icons/test-zone.svg" }
];
