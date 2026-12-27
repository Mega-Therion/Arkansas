export type CivicPage = {
  id: string;
  title: string;
  load: () => Promise<string>;
};

const loadConservatory = () =>
  import("../../commercial/conservatory.md?raw").then((m) => m.default);
const loadBranches = () =>
  import("../../commercial/the-six-branches.md?raw").then((m) => m.default);

export const civicPages: CivicPage[] = [
  {
    id: "armaws",
    title: "ARMAWS",
    load: () => import("../../civic/armaws.md?raw").then((m) => m.default),
  },
  {
    id: "dl-access",
    title: "DL-ACCESS",
    load: () =>
      import("../../civic/drivers-license-reform.md?raw").then((m) => m.default),
  },
  {
    id: "ainsa",
    title: "AINSA",
    load: () =>
      import("../../civic/infant-nutrition-security-act.md?raw").then(
        (m) => m.default,
      ),
  },
  {
    id: "renew",
    title: "RENEW",
    load: () =>
      import("../../civic/project-renew.md?raw").then((m) => m.default),
  },
  {
    id: "rsf",
    title: "RSF",
    load: () =>
      import("../../civic/power-plan-and-entergy-docket.md?raw").then(
        (m) => m.default,
      ),
  },
  {
    id: "foundry",
    title: "foundRY",
    load: () =>
      import("../../commercial/foundry-and-governance.md?raw").then(
        (m) => m.default,
      ),
  },
  {
    id: "one",
    title: "ONE",
    load: () =>
      import("../../commercial/one-natural-energy.md?raw").then(
        (m) => m.default,
      ),
  },
  {
    id: "magna",
    title: "MAGNA",
    load: () => import("../../civic/magna.md?raw").then((m) => m.default),
  },
  {
    id: "5d-efs",
    title: "5D-EFS",
    load: () =>
      import("../../commercial/quartz-archive.md?raw").then((m) => m.default),
  },
  { id: "conservatory", title: "ConservatoRY", load: loadConservatory },
  { id: "forestry", title: "ForestRY", load: loadConservatory },
  { id: "treasury", title: "TreasuRY", load: loadConservatory },
  { id: "recovery", title: "recoveRY", load: loadBranches },
  { id: "refinery", title: "refineRY", load: loadBranches },
  { id: "delivery", title: "deliveRY", load: loadBranches },
  { id: "memory", title: "memoRY", load: loadBranches },
  { id: "library", title: "libraRY", load: loadBranches },
  { id: "factory", title: "factoRY", load: loadBranches },
];
