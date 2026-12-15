// ~book club~ wrapped. Reads BOOKS from data.js and builds one <section> per slide.
// Numbers are computed from the data; the jokes are written by hand for 2026.

const YEAR = 2026;

// A joke, not security: the answer and all the data are readable in the page source.
const PASSWORD = "banger";

// ---------- numbers ----------

const mean = (xs) => xs.reduce((sum, x) => sum + x, 0) / xs.length;
const yearOf = (book) => Number(book.date.slice(0, 4));
const monthOf = (book) => Number(book.date.slice(5, 7));
const avg = (book) => mean(Object.values(book.ratings));
const spread = (book) => Math.max(...Object.values(book.ratings)) - Math.min(...Object.values(book.ratings));
const byAvg = (a, b) => avg(b) - avg(a);
const dateText = (book, options) => new Date(book.date + "T12:00").toLocaleDateString("en-US", options);
const shortDate = (book) => dateText(book, { month: "short", day: "numeric" });

const years = [...new Set(BOOKS.map(yearOf))];
const rated = BOOKS.filter((book) => book.ratings);
const allRatings = rated.flatMap((book) => Object.values(book.ratings));
const allRanked = [...rated].sort(byAvg);

const thisYear = BOOKS.filter((book) => yearOf(book) === YEAR);
const yearRatings = thisYear.flatMap((book) => Object.values(book.ratings));
const ranked = [...thisYear].sort(byAvg);
const raters = [...new Set(thisYear.flatMap((book) => Object.keys(book.ratings)))];

// Each rater's average for the year, most generous first.
const critics = raters
  .map((name) => {
    const ratings = thisYear.filter((book) => book.ratings[name] != null).map((book) => book.ratings[name]);
    return { name, avg: mean(ratings), books: ratings.length };
  })
  .sort((a, b) => b.avg - a.avg);

// Average distance between two people's ratings on the books they both rated this year.
function gap(a, b) {
  const shared = thisYear.filter((book) => book.ratings[a] != null && book.ratings[b] != null);
  return mean(shared.map((book) => Math.abs(book.ratings[a] - book.ratings[b])));
}

// Every pair of this year's raters, closest first.
const pairs = raters
  .flatMap((a, i) => raters.slice(i + 1).map((b) => ({ a, b, gap: gap(a, b) })))
  .sort((x, y) => x.gap - y.gap);

// ---------- looks borrowed from the real covers ----------

const PLANE = `
  <svg class="plane" viewBox="0 0 220 90" aria-hidden="true">
    <path d="M30 34 8 4h22l30 30z" fill="#fff"/>
    <path d="M24 32h150c22 0 38 8 40 13-2 6-18 13-40 13H24a13 13 0 0 1 0-26z" fill="#fff"/>
    <path d="M104 50 62 88h24l52-38z" fill="#dfe8ef"/>
    <rect x="96" y="60" width="28" height="11" rx="5.5" fill="#c9d5df"/>
    <path d="M24 48h178" stroke="#c8231d" stroke-width="3"/>
    <path d="M190 37c8 1 14 4 17 6h-18z" fill="#16324f"/>
    <g fill="#5aa9d6">${[...Array(10)].map((_, i) => `<circle cx="${52 + i * 12}" cy="40" r="2.2"/>`).join("")}</g>
  </svg>`;

// The alphabet, losing letters in the order the novel bans them.
const ALPHABET = `
  <p class="alphabet" aria-hidden="true">${[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((letter) => {
    const order = "ZQJD".indexOf(letter);
    return order < 0 ? `<span>${letter}</span>` : `<span class="falls" style="--i:${order}">${letter}</span>`;
  }).join("")}</p>`;

// spine and ink color the book on the shelf. look is a CSS class (see style.css) that
// dresses a slide or podium panel like the cover, and art is its decoration.
const COVERS = {
  "The Indifferent Stars Above": { spine: "#1a1744", ink: "#ddd6c4", look: "stars-above", art: `<div class="range"></div>` },
  "Sunburn": { spine: "#ea622f", ink: "#fff8ee" },
  "Beautyland": { spine: "#5a1fb0", ink: "#ffffff" },
  "Sky Daddy": { spine: "#8fcdec", ink: "#a51c1f", look: "sky-daddy", art: PLANE },
  "Transcendent Kingdom": { spine: "#fbd5ca", ink: "#17120f" },
  "Careless People": { spine: "#fd5f56", ink: "#17120f" },
  "The Vegetarian": { spine: "#c81e48", ink: "#ffffff" },
  "Ella Minnow Pea": { spine: "#fdf8c4", ink: "#5a3d1a", look: "minnow-pea", art: ALPHABET },
  "The Spirit Catches You and You Fall Down": { look: "spirit" },
  "Demon Copperhead": { look: "copperhead" },
  "Yellowface": { look: "yellowface", art: `<span class="eyes"><i></i><i></i></span>` },
};
const coverOf = (book) => COVERS[book.title] ?? {};
const spineColors = (book) => `--spine:${coverOf(book).spine}; --spine-ink:${coverOf(book).ink};`;

// ---------- shared bits of markup ----------

// A number that counts up when its slide appears.
const num = (value, digits = 2) => `<span data-count="${value.toFixed(digits)}">${value.toFixed(digits)}</span>`;

// Big words that land one at a time.
const shout = (text) =>
  text.split(" ").map((word, i) => `<span class="rise" style="--i:${i * 2 + 1}">${word}</span>`).join(" ");

// One pill per rating, highest first.
const chips = (book) =>
  Object.entries(book.ratings)
    .sort((a, b) => b[1] - a[1])
    .map(([name, rating], i) => `<li class="rise" style="--i:${i + 4}"><b>${rating}</b> ${name}</li>`)
    .join("");

// Horizontal bar chart. rows: [{ label, value, text }]
const bars = (rows, max) => `
  <ol class="bars">${rows.map((row, i) => `
    <li class="rise" style="--i:${i + 2}">
      <span>${row.label}</span>
      <span class="track"><span class="fill" style="width:${(row.value / max) * 100}%; --i:${i + 2}"></span></span>
      <b>${row.text}</b>
    </li>`).join("")}
  </ol>`;

// The year's books as a pile of blank spines, in their cover colors.
const pile = () => `
  <div class="pile">${thisYear.map((book, i) => `
    <span class="spine drop" style="${spineColors(book)} --i:${thisYear.length - i}"></span>`).join("")}
  </div>`;

// ---------- this year ----------

function opening() {
  return `
  <section class="slide violet rings" data-seconds="6">
    <p class="kicker rise">~book club~</p>
    <h1 class="rise" style="--i:1">Wrapped <em>${YEAR}</em></h1>
    <p class="lede rise" style="--i:2">${thisYear.length} books. ${yearRatings.length} ratings. Plenty of opinions.</p>
    ${pile()}
    <p class="hint">tap to skip · hold to pause</p>
  </section>`;
}

function numbers() {
  const meetings = new Set(thisYear.map((book) => book.date)).size;
  const lastYear = BOOKS.filter((book) => yearOf(book) === YEAR - 1).length;
  return `
  <section class="slide lime stripes">
    <p class="kicker rise">${YEAR} by the numbers</p>
    <dl class="grid">
      <div class="rise" style="--i:1"><dt>${num(thisYear.length, 0)}</dt><dd>books</dd></div>
      <div class="rise" style="--i:2"><dt>${num(meetings, 0)}</dt><dd>meetings</dd></div>
      <div class="rise" style="--i:3"><dt>${num(yearRatings.length, 0)}</dt><dd>ratings handed out</dd></div>
      <div class="rise" style="--i:4"><dt>${num(mean(yearRatings))}</dt><dd>average rating</dd></div>
    </dl>
    <p class="foot rise" style="--i:6">Up from ${lastYear} books in ${YEAR - 1}. It's the first time the count has gone up since 2022.</p>
  </section>`;
}

function shelf() {
  return `
  <section class="slide ink" data-seconds="10">
    <p class="kicker rise">Everything you read this year</p>
    <h2 class="rise" style="--i:1">The ${YEAR} shelf</h2>
    <div class="body">
      <ol class="shelf">${thisYear.map((book, i) => `
        <li class="spine rise" style="${spineColors(book)} --i:${i + 2}">
          <span class="title">${book.title}</span>
          <span class="meta">${shortDate(book)} · ${book.by}'s pick</span>
          <b>${avg(book).toFixed(2)}</b>
        </li>`).join("")}
      </ol>
    </div>
    <p class="foot rise" style="--i:11">Two double features: Sep 24 and Dec 9.</p>
  </section>`;
}

function halves() {
  const half = (label, books, i) => `
        <div class="rise" style="--i:${i}">
          <p class="label">${label}</p>
          <p class="big">${num(books.length, 0)} <small>books</small></p>
          <p>${mean(books.map(avg)).toFixed(2)} average</p>
        </div>`;
  const months = [..."JFMAMJJASOND"].map((letter, i) => {
    const books = thisYear.filter((book) => monthOf(book) === i + 1);
    return `<li>${"<i></i>".repeat(books.length)}<span>${letter}</span></li>`;
  });
  return `
  <section class="slide lemon blobs" data-seconds="10">
    <p class="kicker rise">A year of two halves</p>
    <h2 class="rise" style="--i:1">Slow start, strong finish</h2>
    <div class="body">
      <div class="halves">
        ${half("Jan to Jun", thisYear.filter((book) => monthOf(book) <= 6), 2)}
        ${half("Jul to Dec", thisYear.filter((book) => monthOf(book) > 6), 3)}
      </div>
      <ol class="months rise" style="--i:4">${months.join("")}</ol>
    </div>
    <p class="foot rise" style="--i:5">93 days passed between Dead Money and the Donner Party, the club's second-longest dry spell. Then six books in under five months.</p>
  </section>`;
}

function bookTeaser() {
  return `
  <section class="slide tomato burst teaser" data-seconds="4">
    <p class="kicker rise">Book of the year</p>
    <h2 class="shout">${shout("One book beat the rest.")}</h2>
    <p class="lede rise" style="--i:18">Barely.</p>
  </section>`;
}

function bookOfTheYear() {
  const [first, second, third] = ranked;
  const { look = "tomato burst", art = "" } = coverOf(first);
  return `
  <section class="slide ${look}" data-seconds="10">
    <p class="kicker rise">Book of the year</p>
    <h2 class="rise" style="--i:1">${first.title}</h2>
    <p class="byline rise" style="--i:2">${first.author} · ${first.by}'s pick</p>
    ${art}
    <div class="body">
      <p class="huge rise" style="--i:3">${num(avg(first))}</p>
      <ul class="chips">${chips(first)}</ul>
      <ol class="runners rise" style="--i:12" start="2">
        <li>${second.title} <b>${avg(second).toFixed(2)}</b></li>
        <li>${third.title} <b>${avg(third).toFixed(2)}</b></li>
      </ol>
    </div>
    <p class="foot rise" style="--i:13">${(avg(first) - avg(third)).toFixed(2)} stars between first and third. Recount pending.</p>
  </section>`;
}

function bottomOfThePile() {
  const last = ranked.at(-1);
  const { look = "ink", art = "" } = coverOf(last);
  return `
  <section class="slide ${look}" data-seconds="10">
    <p class="kicker rise">Bottom of the pile</p>
    <h2 class="rise" style="--i:1">${last.title}</h2>
    <p class="byline rise" style="--i:2">${last.author} · ${last.by}'s pick</p>
    ${art}
    <div class="body">
      <p class="huge rise" style="--i:3">${num(avg(last))}</p>
      <ul class="chips">${chips(last)}</ul>
      <p class="stamp">Did not finish<small>Ashley, at 47%</small></p>
    </div>
    <p class="foot rise" style="--i:13">A brutal slog with no end in sight. The Donner Party had it rough too. Nobody went higher than 3.5.</p>
  </section>`;
}

function splitTeaser() {
  return `
  <section class="slide split" data-seconds="4">
    <div class="half"><p class="kicker">Most divisive</p><h2 class="shout">One book</h2></div>
    <div class="half"><h2 class="shout">split the room.</h2></div>
  </section>`;
}

function mostDivisive() {
  const book = [...thisYear].sort((a, b) => spread(b) - spread(a))[0];
  const votes = Object.entries(book.ratings).sort((a, b) => a[1] - b[1]);
  const [lowName, low] = votes[0];
  const [highName, high] = votes.at(-1);
  const { look = "pink", art = "" } = coverOf(book);
  return `
  <section class="slide ${look}" data-seconds="12">
    <p class="kicker rise">Most divisive</p>
    <h2 class="rise" style="--i:1">${book.title}</h2>
    ${art}
    <div class="body">
      <div class="duel rise" style="--i:2">
        <div><p class="big">${low}</p><p>${lowName}</p></div>
        <p class="vs">vs</p>
        <div><p class="big">${high}</p><p>${highName}</p></div>
      </div>
      ${bars(votes.map(([name, rating]) => ({ label: name, value: rating, text: rating })), 5)}
    </div>
    <p class="foot rise" style="--i:10">In Sam's defense, she had the audiobook, and a novel about letters vanishing from the page loses something out loud. The ${spread(book)}-point split ties the club record.</p>
  </section>`;
}

function theCritics() {
  const rows = critics.map((critic) => ({
    label: critic.name + (critic.books < thisYear.length ? "*" : ""),
    value: critic.avg,
    text: critic.avg.toFixed(2),
  }));
  return `
  <section class="slide pink stripes">
    <p class="kicker rise">The critics</p>
    <h2 class="rise" style="--i:1">Who was easy to please</h2>
    <div class="body">
      ${bars(rows, 5)}
    </div>
    <p class="foot rise" style="--i:10">Rafa never went below a 3. Sam gave two 5s and a 1.75.<br>*Bobby rated 5 of the ${thisYear.length}.</p>
  </section>`;
}

function tasteTwins() {
  const closest = pairs[0];
  const furthest = pairs.at(-1);
  const matches = raters.map((name) => {
    const pair = pairs.find((p) => p.a === name || p.b === name);
    return `<li><b>${name}</b><span>${pair.a === name ? pair.b : pair.a}</span><i>${pair.gap.toFixed(2)}</i></li>`;
  });
  return `
  <section class="slide cobalt venn" data-seconds="11">
    <p class="kicker rise">Taste twins</p>
    <h2 class="rise" style="--i:1">Who reads like whom</h2>
    <div class="body">
      <div class="pairs">
        <p class="rise" style="--i:2"><span class="label">Most in sync</span><b>${closest.a} &amp; ${closest.b}</b>${closest.gap.toFixed(2)} stars apart on average</p>
        <p class="rise" style="--i:3"><span class="label">Least in sync</span><b>${furthest.a} &amp; ${furthest.b}</b>${furthest.gap.toFixed(2)} stars apart</p>
      </div>
      <p class="label rise" style="--i:4">Your closest reader</p>
      <ul class="matches rise" style="--i:5">${matches.join("")}</ul>
    </div>
    <p class="foot rise" style="--i:6">Bobby has only rated 5 books, which leaves less time to disagree with anyone.</p>
  </section>`;
}

function awards() {
  const list = [
    ["Rafa", "The Enthusiast", "Half a star above the room, all year."],
    ["Sam", "The Wildcard", "Two 5s, a 2 and a 1.75. No middle gear."],
    ["Ashley", "Picker of the Year", "Brought Sky Daddy. Also brought Ella Minnow Pea."],
    ["Nicole", "The Even Keel", "Steadiest ratings in the room. Nothing under a 3 all year."],
    ["Amy", "Lone Dissent", "A 2 for Sunburn while Rafa and Ashley said 4.5."],
    ["Janet", "Perfect Attendance", "Sixteen ratings in a row. Hasn't skipped a book yet."],
    ["Bobby", "Comeback", "Back on the scoreboard."],
  ];
  return `
  <section class="slide violet blobs" data-seconds="16">
    <p class="kicker rise">Everyone gets one</p>
    <h2 class="rise" style="--i:1">${YEAR} awards</h2>
    <div class="body">
      <ul class="awards">${list.map(([who, award, why], i) => `
        <li class="rise" style="--i:${i + 2}"><span class="who">${who}</span><div><b>${award}</b><p>${why}</p></div></li>`).join("")}
      </ul>
    </div>
  </section>`;
}

// ---------- the throwback ----------

function rewind() {
  const countdown = [...years].reverse();
  return `
  <section class="slide ink burst teaser" data-seconds="5">
    <p class="kicker rise">The throwback</p>
    <h2 class="shout">${shout("Now rewind.")}</h2>
    <p class="reel" style="--steps:${countdown.length - 1}"><span>${countdown.join("<br>")}</span></p>
  </section>`;
}

function throwback() {
  const first = BOOKS[0];
  const counts = years.map((year) => BOOKS.filter((book) => yearOf(book) === year).length);
  const members = new Set(BOOKS.flatMap((book) => [book.by, ...Object.keys(book.ratings ?? {})]));
  return `
  <section class="slide kraft" data-seconds="10">
    <p class="kicker rise">And now, way back</p>
    <h2 class="rise" style="--i:1">${dateText(first, { month: "short", day: "numeric", year: "numeric" })}</h2>
    <div class="body">
      <p class="lede rise" style="--i:2">${first.by} picks <em>${first.title}</em>. Nobody is keeping score yet.</p>
      <dl class="trio rise" style="--i:3">
        <div><dt>${num(BOOKS.length, 0)}</dt><dd>books</dd></div>
        <div><dt>${num(years.length, 0)}</dt><dd>years</dd></div>
        <div><dt>${num(members.size, 0)}</dt><dd>members</dd></div>
      </dl>
      <ol class="years">${years.map((year, i) => `
        <li><span class="col" style="--h:${counts[i] / Math.max(...counts)}; --i:${i + 4}">${counts[i]}</span>’${String(year).slice(2)}</li>`).join("")}
      </ol>
    </div>
    <p class="foot rise" style="--i:12">Twelve books in 2020. One a month. There was not much else going on.</p>
  </section>`;
}

// What else was going on around the time of a meeting, keyed by book.
const MEANWHILE = {
  "Recursion": "Parasite won Best Picture the next night.",
  "Dawn": "Animal Crossing and Tiger King: 11 days out.",
  "Exhalation": "Peak sourdough starter and whipped coffee.",
  "Severance": "A week after the internet met X Æ A-12.",
  "The Three-Body Problem": "Four days before Emily in Paris premiered.",
  "The Great Believers": "Four days before The Queen's Gambit.",
  "Interior Chinatown": "Fresh off its National Book Award.",

  "The Orphan Master's Son": "Peak sea shanty TikTok.",
  "Prisoners of Geography": "Two weeks before a ship blocked the Suez.",
  "One to Watch": "Bennifer 2.0 was days away.",
  "Lone Rider": "The night the Bucks won the NBA title.",
  "Ella Enchanted": "The night after the first White Lotus finale.",
  "Sabrina": "Met Gala night. Squid Game: four days out.",
  "Tales of the City": "The month Wordle quietly went public.",
  "The Song of Achilles": "Paul Rudd was the new Sexiest Man Alive.",

  "Bad Blood": "Weeks after the Elizabeth Holmes verdict.",
  "Little Weirds": "The day The Dropout premiered. A book late.",
  "Where the Crawdads Sing": "Bridgerton was back. Your first ratings.",
  "Land of Big Numbers": "Kate Bush was back on the charts.",
  "The Cryptopians": "The Bear was three weeks old. Yes, chef.",
  "The Prophets": "Peak BeReal. Two minutes to post.",
  "The Push": "The day after Heidi Klum dressed as a worm.",
  "Murder on the Orient Express": "ChatGPT was two weeks old.",

  "Swearing Is Good for You": "A week after Prince Harry's Spare.",
  "The Spirit Catches You and You Fall Down": "Two weeks before the AI puffer-jacket pope.",
  "Notes on an Execution": "Two days before Zelda: Tears of the Kingdom.",
  "Yellowface": "Connections was three weeks old. Barbenheimer was two weeks out.",
  "Lonely Castle in the Mirror": "The summer of girl dinner.",
  "Four Treasures of the Sky": "Men were thinking about the Roman Empire.",
  "When Breath Becomes Air": "The eve of OpenAI's five-day CEO firing.",

  "Demon Copperhead": "Super Bowl Sunday. You met anyway.",
  "The Library at Mount Char": "Days after the Glasgow Willy Wonka fiasco. NYT Strands was three days old.",
  "Victim": "Four days before Kendrick's “Not Like Us.”",
  "Chain-Gang All-Stars": "Brat summer. Five days after Raygun.",
  "Monstrous Regiment": "Peak Moo Deng.",
  "The Mad Women's Ball": "Weeks after the Chalamet lookalike contest.",
  "Holly": "“Brain rot” was the new word of the year.",

  "The Fifth Season": "Ten days after TikTok went dark for a night.",
  "Nightbitch": "Mid “100 men vs. one gorilla.” Chicago's pope: 10 days out.",
  "Educated": "Peak Labubu.",
  "I Who Have Never Known Men": "The day Taylor and Travis got engaged. The NYT Mini went paid that week.",
  "The Immortal Life of Henrietta Lacks": "The day after the Louvre heist.",
  "Dead Money": "Spotify had just guessed everyone's age.",

  "The Indifferent Stars Above": "Three weeks after Pokémon turned 30.",
  "Sunburn": "Ten days before the World Cup kicked off.",
  "Beautyland": "Weeks after Taylor and Travis's wedding.",
  "Sky Daddy": "Three days before Madonna ran the VMAs.",
  "Transcendent Kingdom": "Ten days after The Pitt won its Emmy.",
  "Careless People": "Sixteen days before GTA VI finally landed.",
  "Ella Minnow Pea": "A week after Spotify's version of this.",
};

// One slide per year: every book, with what was happening in the world next to some of them.
function yearInTheWorld(year, i) {
  const themes = ["violet", "lime", "pink", "cobalt", "lemon", "tomato", "ink"];
  const books = BOOKS.filter((book) => yearOf(book) === year);
  const rows = books.map((book, row) => `
      <li class="rise" style="--i:${row + 2}">
        <span class="month">${dateText(book, { month: "short" })}</span>
        <span class="title">${book.title}</span>
        <span class="who">${book.by}</span>
        ${MEANWHILE[book.title] ? `<span class="world">${MEANWHILE[book.title]}</span>` : ""}
      </li>`);
  return `
  <section class="slide ${themes[i % themes.length]} year" data-seconds="10">
    <p class="kicker rise">Meanwhile, out in the world</p>
    <h2 class="rise" style="--i:1">${year} <small>${books.length} books</small></h2>
    <ul class="timeline">${rows.join("")}</ul>
  </section>`;
}

// The three best-rated books ever, each dressed like its cover.
function podium() {
  const places = allRanked.slice(0, 3).map((book, i) => {
    const { look = "", art = "" } = coverOf(book);
    return `
      <li class="${look} rise" style="--i:${i * 4 + 1}">
        ${art}
        <span class="place">${i + 1}</span>
        <h3>${book.title}</h3>
        <p>${book.by}'s pick · ${yearOf(book)}</p>
        <b>${avg(book).toFixed(2)}</b>
      </li>`;
  });
  return `
  <section class="slide ink podium" data-seconds="11">
    <p class="kicker rise">The all-time podium</p>
    <ol class="covers">${places.join("")}</ol>
  </section>`;
}

function allTimeShelf() {
  const row = (book, i) => `
    <li class="rise" style="--i:${i + 2}"><span>${book.title} <small>${book.by}</small></span><b>${avg(book).toFixed(2)}</b></li>`;
  return `
  <section class="slide tomato rings" data-seconds="12">
    <p class="kicker rise">Since ratings began in 2022</p>
    <h2 class="rise" style="--i:1">All-time shelf</h2>
    <div class="body">
      <p class="label rise" style="--i:2">Top five</p>
      <ol class="rank">${allRanked.slice(0, 5).map(row).join("")}</ol>
      <p class="label rise" style="--i:7">Bottom five</p>
      <ol class="rank">${allRanked.slice(-5).reverse().map((book, i) => row(book, i + 6)).join("")}</ol>
    </div>
    <p class="foot rise" style="--i:13">${rated.length} books rated, ${allRatings.length} ratings. The Spirit Catches You got four 5s, and a 4 from Sam.</p>
  </section>`;
}

function pickers() {
  const names = [...new Set(BOOKS.map((book) => book.by))];
  const rows = names
    .map((name) => ({ label: name, value: BOOKS.filter((book) => book.by === name).length }))
    .sort((a, b) => b.value - a.value);
  // Best average among people with at least three rated picks.
  const best = names
    .map((name) => ({ name, picks: rated.filter((book) => book.by === name) }))
    .filter((picker) => picker.picks.length >= 3)
    .map((picker) => ({ name: picker.name, avg: mean(picker.picks.map(avg)) }))
    .sort((a, b) => b.avg - a.avg)[0];
  return `
  <section class="slide lime blobs" data-seconds="11">
    <p class="kicker rise">Who chose all this</p>
    <h2 class="rise" style="--i:1">The pickers</h2>
    <div class="body">
      ${bars(rows.map((row) => ({ ...row, text: row.value })), rows[0].value)}
    </div>
    <p class="foot rise" style="--i:15">Best batting average: ${best.name}, whose picks score ${best.avg.toFixed(2)}. Bobby's only pick was Interior Chinatown in December 2020. Due for another.</p>
  </section>`;
}

function marginNotes() {
  const notes = [
    `<b>The Poppy War</b> got five ratings and every one was a 4. Still the only unanimous book.`,
    `<b>Rafa and Ashley</b> have rated all ${rated.length} books. Perfect attendance.`,
    `<b>3.875.</b> Rafa's rating for Monstrous Regiment, and the most precise number on the sheet.`,
    `<b>R. F. Kuang</b> is the only author you've read twice.`,
    `<b>${allRatings.filter((rating) => rating === 5).length} perfect 5s</b> out of ${allRatings.length} ratings. Four of them are Sam's.`,
    `The notes column has been used <b>once</b> in seven years. Land of Big Numbers: “this is a banger.”`,
  ];
  return `
  <section class="slide lemon stripes" data-seconds="16">
    <p class="kicker rise">Found in the sheet</p>
    <h2 class="rise" style="--i:1">Margin notes</h2>
    <div class="body">
      <ul class="notes">${notes.map((note, i) => `<li class="rise" style="--i:${i + 2}">${note}</li>`).join("")}</ul>
    </div>
  </section>`;
}

// ---------- the ending ----------

// One card with the year on it, made to be screenshotted.
function summary() {
  const list = (items) => items.map((item, i) => `<li><span>${i + 1}</span>${item}</li>`).join("");
  return `
  <section class="slide ink summary" data-seconds="20">
    <div class="recap rise">
      <div class="artwork burst">${pile()}</div>
      <div class="cols">
        <div><p class="label">Top books</p><ol>${list(ranked.slice(0, 5).map((book) => book.title))}</ol></div>
        <div><p class="label">Easiest to please</p><ol>${list(critics.slice(0, 5).map((critic) => critic.name))}</ol></div>
      </div>
      <dl class="cols">
        <div><dt class="label">Books read</dt><dd>${thisYear.length}</dd></div>
        <div><dt class="label">Average rating</dt><dd>${mean(yearRatings).toFixed(2)}</dd></div>
      </dl>
      <p class="brand"><span>~book club~ wrapped</span><span>${YEAR}</span></p>
    </div>
    <p class="hint rise" style="--i:8">screenshot this one for the group chat</p>
  </section>`;
}

function finale() {
  const upNext = ["Lost Lambs", "Assassin's Apprentice", "North Woods"];
  return `
  <section class="slide pink burst finale">
    <p class="kicker rise">That's a wrap</p>
    <h2 class="shout">${shout(`See you in ${YEAR + 1}`)}</h2>
    <p class="label rise" style="--i:10">First on next year's shelf</p>
    <ol class="shelf next">${upNext.map((title, i) => `
      <li class="spine rise" style="--i:${i * 2 + 11}"><span class="title">${title}</span><b>#${BOOKS.length + 1 + i}</b></li>`).join("")}
    </ol>
    <button type="button" id="replay" class="rise" style="--i:18">Read it again</button>
  </section>`;
}

// ---------- the stage ----------

const slideBuilders = [
  opening, numbers, shelf, halves,
  bookTeaser, bookOfTheYear, bottomOfThePile,
  splitTeaser, mostDivisive, theCritics, tasteTwins, awards,
  rewind, throwback, ...years.map((year, i) => () => yearInTheWorld(year, i)),
  podium, allTimeShelf, pickers, marginNotes,
  summary, finale,
];

const stage = document.getElementById("stage");
const gate = document.getElementById("gate");
const progress = document.getElementById("progress");

document.getElementById("slides").innerHTML = slideBuilders.map((build) => build()).join("");
const slides = [...document.querySelectorAll(".slide")];

// One progress segment per slide. Its bar fills over the slide's reading time, then the next slide plays.
progress.innerHTML = slides.map((slide) => `<i style="--seconds:${slide.dataset.seconds ?? 9}s"><b></b></i>`).join("");
progress.addEventListener("animationend", () => show(current + 1));

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
let current = 0;

function countUp(el) {
  const target = Number(el.dataset.count);
  const digits = (el.dataset.count.split(".")[1] ?? "").length;
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min((now - start) / 900, 1);
    el.textContent = (target * (1 - (1 - t) ** 3)).toFixed(digits);
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function show(index) {
  const next = Math.max(0, Math.min(index, slides.length - 1));
  // The slide being left stays underneath while the new one wipes in over it.
  slides.forEach((slide, i) => {
    slide.classList.toggle("leaving", i === current && next !== current);
    slide.classList.toggle("active", i === next);
  });
  current = next;
  [...progress.children].forEach((segment, i) => {
    segment.classList.toggle("done", i < current);
    segment.classList.toggle("now", i === current);
  });
  if (!reducedMotion) slides[current].querySelectorAll("[data-count]").forEach(countUp);
}

// Holding a finger down pauses everything; letting go resumes.
let pressedAt = 0;
stage.addEventListener("pointerdown", () => {
  pressedAt = performance.now();
  stage.classList.add("paused");
});
for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
  stage.addEventListener(type, () => stage.classList.remove("paused"));
}

// A quick tap on the left third goes back, anywhere else goes forward.
stage.addEventListener("click", (event) => {
  const wasHold = performance.now() - pressedAt > 350;
  if (!gate.hidden || wasHold || event.target.closest("button")) return;
  const { left, width } = stage.getBoundingClientRect();
  show(current + (event.clientX - left < width * 0.3 ? -1 : 1));
});

document.addEventListener("keydown", (event) => {
  if (!gate.hidden) return;
  if (event.key === "ArrowRight" || event.key === " ") show(current + 1);
  if (event.key === "ArrowLeft") show(current - 1);
});

document.getElementById("replay").addEventListener("click", () => show(0));

function unlock() {
  sessionStorage.setItem("unlocked", "yes");
  gate.hidden = true;
  progress.hidden = false;
  show(0);
}

gate.addEventListener("submit", (event) => {
  event.preventDefault();
  if (gate.elements.password.value.trim().toLowerCase() === PASSWORD) return unlock();
  document.getElementById("gate-error").hidden = false;
  gate.classList.add("wrong");
  gate.addEventListener("animationend", () => gate.classList.remove("wrong"), { once: true });
});

if (sessionStorage.getItem("unlocked")) unlock();
