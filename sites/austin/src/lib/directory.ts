import { brand } from "../brand/manifest";

export const sections = {
  about: "About",
  games: "Games",
  work: "Work",
  contact: "Contact",
};
export const rooms = {
  living: "Living room",
  kitchen: "Kitchen",
  bedroom: "Bedroom",
  bathroom: "Bathroom",
  hall: "Hall",
};
export type Section = keyof typeof sections;
export type Link = [string, string];
export type Entry = {
  id: string;
  room: keyof typeof rooms;
  section: Section;
  label: string;
  title: string;
  body: string;
  more?: string;
  links: Link[];
};
const org = brand.organization;
const studio: Link = ["Minnsace", org.url],
  git: Link = ["GitHub", org.sameAs[1]],
  itch: Link = ["itch.io", org.sameAs[3]],
  steam: Link = ["Steam", org.sameAs[4]];
export const company: Link[] = [
  studio,
  git,
  itch,
  ["X · @minnsace", org.sameAs[2]],
  ["LinkedIn · Minnsace", org.sameAs[0]],
  ["YouTube · Minnsace", org.sameAs[5]],
  ["TikTok", org.sameAs[6]],
  ["Bluesky", org.sameAs[7]],
  ["Facebook", org.sameAs[8]],
  [org.email, "mailto:" + org.email],
];
const profiles: Link[] = brand.socials.map((s) => [
  s.id === "x" ? "X · @AustinMcGaugh" : s.label,
  s.href,
]);
const email: Link = [brand.email, "mailto:" + brand.email];
const resume: Link = ["Résumé (PDF)", "/resume.pdf"];
const gameList =
  "Deadlight Tavern, The Lethecary, After Vespers, ABSOLUTION, NARROWGATE and Mossback.";
const entries: Entry[] = [];
function add(
  id: string,
  room: Entry["room"],
  section: Section,
  label: string,
  title: string,
  body: string,
  links: Link[] = [],
  more?: string,
) {
  entries.push({ id, room, section, label, title, body, links, more });
}
add(
  "desk",
  "living",
  "work",
  "Desk · work and projects",
  "At the desk",
  "BeThere Immersive by day, Minnsace by night. I’m a software engineer and game developer, and I founded Minnsace Inc.",
  [git, profiles[1], resume],
  "I sketched FreeSnakeGame in Microsoft Paint and built it with GitHub Copilot. It runs in a browser using Python, pygame-ce and WebAssembly.",
);
add(
  "games-shelf",
  "living",
  "games",
  "Games shelf",
  "Games by Minnsace",
  gameList,
  [steam, itch],
  "Deadlight Tavern was the first Minnsace release. The Lethecary is in development. I also made FreeSnakeGame, an infinite-world browser game.",
);
add(
  "fridge",
  "kitchen",
  "about",
  "Fridge · about Austin Hunter McGaugh",
  brand.name,
  brand.tagline +
    " On my fridge you’ll find a grocery list, coffee and a reminder about Mia’s vet visit.",
  [email, studio],
);
add(
  "contact",
  "kitchen",
  "contact",
  "Fridge note · contact",
  "Get in touch",
  "Email me about software engineering, game development or other work.",
  [email, ...profiles, itch],
);
add(
  "bookshelf",
  "living",
  "about",
  "Bookshelf · influences",
  "On the bookshelf",
  "Morning prayer and reading come before code. Daily Verse brings a Bible verse into a puzzle each day.",
  [],
  "“Thy word is a lamp unto my feet, and a light unto my path.” Psalm 119:105 (KJV)",
);
add(
  "cat",
  "living",
  "about",
  "Mia · meet the cat",
  "Mia",
  "Five years old and usually on the top perch. She runs the place.",
);
add(
  "counter",
  "kitchen",
  "work",
  "Counter · the studio",
  "Minnsace Inc.",
  "Coffee first. Then it’s time to work on software and games at the independent game studio I founded.",
  company,
  "Deadlight Tavern is free on Steam. The Lethecary is in development. FreeSnakeGame.com is one of my projects.",
);
add(
  "bed",
  "bedroom",
  "work",
  "Bed · journal",
  "Before sleep",
  "At the end of the day I write things down. One journal entry starts with a $5 domain and ends with a game.",
  [
    ["FreeSnakeGame", "https://freesnakegame.com/"],
    ["GitHub · source", "https://github.com/minnsace/free-snake-game"],
  ],
  "I wanted the game to work well on phones. Touch anywhere and a joystick appears under your thumb. Let go and it disappears.",
);
add(
  "mirror",
  "bathroom",
  "games",
  "Mirror · Daily Verse",
  "Daily Verse",
  "One verse every morning. Daily Verse is a published Bible puzzle app for iOS and Android.",
  [],
  "“Thy word is a lamp unto my feet, and a light unto my path.” Psalm 119:105 (KJV)",
);
add(
  "poster-deadlight-tavern",
  "living",
  "games",
  "Deadlight Tavern",
  "Deadlight Tavern",
  "Serve the regulars, collect tips, then defend the tavern. Minnsace’s first release is free on Steam for one to four players.",
  [steam, ["itch.io", "https://minnsace.itch.io/deadlight-tavern"]],
  "Released July 18, 2022 on Windows. Play solo or in online co-op. A Steam account is required.",
);
add(
  "poster-lethecary",
  "living",
  "games",
  "The Lethecary",
  "The Lethecary",
  "You’re a psychiatrist for survivors of the paranormal. Step into their dreams and rewrite their memories.",
  [studio],
  "This first-person psychological horror game is in development for Windows in Forge, Minnsace’s Gaussian-splat engine.",
);
add(
  "poster-after-vespers",
  "living",
  "games",
  "After Vespers",
  "After Vespers",
  "A short, quiet game about the hour after evening prayer. In development.",
);
add(
  "poster-absolution",
  "living",
  "games",
  "ABSOLUTION",
  "ABSOLUTION",
  "An exorcist, a vampire and a town held hostage by its dead. In development in Forge.",
);
add(
  "poster-narrowgate",
  "living",
  "games",
  "NARROWGATE",
  "NARROWGATE",
  "A full game in development in Forge.",
);
add(
  "poster-mossback",
  "living",
  "games",
  "Mossback",
  "Mossback",
  "A Forge benchmark that grew into a playable demo on itch.io.",
  [itch],
);
add(
  "poster-daily-verse",
  "living",
  "games",
  "Daily Verse · poster",
  "Daily Verse",
  "One verse and one puzzle each day. Available on iOS and Android.",
);
add(
  "window",
  "living",
  "work",
  "Window · writing",
  "At the window",
  "The city stays awake while I write in the journal.",
  [["FreeSnakeGame", "https://freesnakegame.com/"]],
);
add(
  "chair",
  "living",
  "about",
  "Reading chair",
  "The reading chair",
  "Most mornings start here before I head to the desk.",
);
add(
  "bible",
  "living",
  "about",
  "Bible · mornings",
  "My Bible",
  "The day starts with morning prayer. Then comes code.",
);
add(
  "cross",
  "living",
  "about",
  "Cross · faith",
  "The cross",
  "The cross is the center of the room, and of everything else in it.",
);
add(
  "clock",
  "living",
  "about",
  "Clock · Kansas City",
  "Kansas City",
  "My cyber space follows Kansas City time. Weather data can occasionally be wrong or unavailable.",
);
add(
  "door",
  "living",
  "about",
  "Front door · controls",
  "Welcome in",
  "Click Explore to lock the mouse. Look around and walk with W A S D. Click or press E to interact. Esc frees the mouse. Click anywhere in the room to lock again. Alt-click opens an object directly. M or Tab opens the index. On touch, use the left stick to walk and the right stick to look.",
  [],
  "On a phone, slide either thumb from its resting spot. Push farther to move faster. Tap an object to open it. Tap a clear spot on the floor to walk there. Escape closes a panel.",
);
export const directory = entries;
export const byId = new Map(entries.map((e) => [e.id, e]));
