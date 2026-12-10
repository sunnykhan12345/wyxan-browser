import 'dotenv/config';

import mongoose from 'mongoose';
import {
  sanitizeSiteHtml,
  stripHtmlToText,
} from '../common/sanitize-html.js';
import Site from '../sites/site.model.js';
import User from '../users/user.model.js';
import Visit from '../visits/visit.model.js';

// `npm run seed`        upserts the seeded web; anything published or visited
//                       since is left alone, and nothing is ever duplicated.
// `npm run seed:reset`  wipes people, sites and visits first, so the database
//                       is exactly the seeded web again (use before recording).
const RESET = process.argv.includes('--reset');

const BASE = new Date('2026-12-09T09:00:00.000Z');

function fixedId(number) {
  return new mongoose.Types.ObjectId(number.toString(16).padStart(24, '0'));
}

const users = [
  { _id: fixedId(1), name: 'Avery Moss' },
  { _id: fixedId(2), name: 'Noah Wren' },
  { _id: fixedId(3), name: 'Iris Vale' },
  { _id: fixedId(4), name: 'Theo Lark' },
  { _id: fixedId(5), name: 'June Bell' },
];

// Paragraphs may hold inline links written as [[address|label]].
// `links` is the "Further along" list at the foot of each page; its labels are
// the ones the QA guide and the walkthrough click, so keep them stable.
// Vocabulary deliberately overlaps (fog, lantern, path, moths, pencil, map...)
// so a search has to rank several pages, not just find one.
const siteSeeds = [
  {
    id: 101,
    address: 'tidepool.zz',
    title: 'The Tidepool Notebook',
    author: 'Mara Fen',
    paragraphs: [
      'At low tide, the pools keep small pieces of the sky. A patient visitor can watch clouds pass twice: once overhead and once among the stones. We return here to notice what a hurried walk misses.',
      'The best pools sit just below the sea wall, where the rock is ridged like an old map. Anemones close when a shadow crosses them, and the hermit crabs trade shells with the seriousness of a market morning. I keep a pencil tally of who lives where; it changes every week, and I have stopped expecting it not to.',
      'When the fog comes in, the pools go grey and still, and the only light on the shore is the old [[lantern.zz|lantern at the end of the jetty]]. That is usually when I close the notebook and walk home along the reeds.',
      'Rules I keep: lift nothing, turn every stone back the way it lay, and leave before the water does.',
    ],
    links: [
      ['lantern.zz', 'Read about the shore lanterns'],
      ['reedbank.zz', 'Follow the path through the reeds'],
      ['unmade-island.zz', 'Look for the unmade island'],
    ],
  },
  {
    id: 102,
    address: 'lantern.zz',
    title: 'A Lantern for the Shore',
    author: 'Oren Bell',
    paragraphs: [
      'The old lantern does not brighten the whole coast. It gives one safe circle to whoever is standing nearby, and lets the dark remain a place rather than a problem.',
      'It was lit by hand for forty winters. The keeper\'s log, which now lives on the [[weatherdesk.zz|weather desk]], records each evening in the same plain way: time lit, wind, how many boats came in. Some nights the only entry is "fog, no boats, lit anyway."',
      'Moths gather on the glass in summer. Children come to count them; walkers come to stand in the circle for a minute before going on along the shore path. Nobody has ever asked the lantern to do more, and it has never offered.',
      'A lighthouse warns. A lantern keeps company.',
    ],
    links: [
      ['tidepool.zz', 'Return to the tidepools'],
      ['weatherdesk.zz', 'Check the weather desk'],
    ],
  },
  {
    id: 103,
    address: 'reedbank.zz',
    title: 'Notes from the Reedbank',
    author: 'Mara Fen',
    paragraphs: [
      'A ribbon of reeds bends in the same direction as the wind, though each stem makes its own small decision. In spring, their rustling is quieter than rain and lasts much longer.',
      'I come here with the same pencil I use at the tidepools and write down only what moves: the reeds, the water, a heron that pretends not to see me. The wind notes go to the weather desk on Fridays.',
      'In autumn the seed heads turn the colour of weak tea and the whole bank sounds like a held breath. A narrow path runs along the edge; the [[maproom.zz|map room]] has it drawn as a dotted line, which feels right, since half the year it is under water.',
      'If you walk it, go slowly. The reeds hide the edge better than any sign could.',
    ],
    links: [
      ['maproom.zz', 'Open the map room'],
      ['weatherdesk.zz', 'Compare the wind notes'],
    ],
  },
  {
    id: 104,
    address: 'weatherdesk.zz',
    title: 'The Weather Desk',
    author: 'Oren Bell',
    paragraphs: [
      'This desk keeps observations, not predictions. A row of pencil marks records the morning fog, the afternoon clearing, and the moment everyone stopped checking the sky.',
      'Every morning the desk opens with three questions: what is the sky doing, what is the wind doing, and what did we expect yesterday that did not happen. The answers go into a ledger with a soft cover and a stubborn spine.',
      'Fog is the desk\'s favourite subject. It arrives off the water without a sound, takes the lantern first, then the jetty, then the far end of the lane. Some mornings the whole page reads fog, fog, lifting, fog.',
      'We keep the [[reedbank.zz|reedbank wind notes]] here too, and the lantern keeper\'s old log, so that anyone curious can see forty winters of weather in one place.',
      'Rain gauge this week: a little more than last week, a little less than hoped.',
    ],
    links: [
      ['reedbank.zz', 'Read the reedbank notes'],
      ['windowseat.zz', 'Look out from the window seat'],
    ],
  },
  {
    id: 105,
    address: 'maproom.zz',
    title: 'A Map with Room to Wander',
    author: 'Mara Fen',
    paragraphs: [
      'A map is an invitation to get pleasantly lost. This one marks benches, footbridges, and places where the path becomes a question instead of an instruction.',
      'The map on the big table was drawn by many hands. Someone added every bench along the shore path; someone else marked where the reeds flood in spring. Off the coast there is a small blank patch labelled only [[unmade-island.zz|an island nobody finished]], and people keep asking where it is.',
      'The drawers hold older versions: a map from before the footbridge, a map that shows the teahouse as a tent, a map with the night garden written in pencil and then rubbed out.',
      'Take a copy if you like. Bring it back with something added.',
    ],
    links: [
      ['teahouse.zz', 'Rest at the teahouse'],
      ['papertrail.zz', 'See how the map was recorded'],
    ],
  },
  {
    id: 106,
    address: 'teahouse.zz',
    title: 'The Teahouse by the Path',
    author: 'Oren Bell',
    paragraphs: [
      'Tea cools at its own pace. The teahouse keeps a kettle ready for walkers, mapmakers, and anyone who needs a quiet pause before choosing which path to take next.',
      'It began as a tent on the map room\'s oldest map and became a hut with a stove, four tables and a window that faces the path. The menu is short: black tea, smoked tea, and whatever the last walker left in the tin.',
      'Mapmakers spread their sheets across the corner table. Walkers dry their boots by the stove. Nobody is hurried out; the only rule is that whoever finishes the pot puts fresh water on to boil.',
      'From the doorway you can see two ways on: the quiet room up the hill, or the long path back down to the shore.',
    ],
    links: [
      ['quietroom.zz', 'Visit the quiet room'],
      ['tidepool.zz', 'Walk back to the tidepool'],
    ],
  },
  {
    id: 107,
    address: 'quietroom.zz',
    title: 'A Small Quiet Room',
    author: 'Mara Fen',
    paragraphs: [
      'Quiet is something we make together. Here, the windows face a garden and the chairs are set far enough apart for each visitor to keep a little space of their own.',
      'There is no sign asking for silence. People simply lower their voices at the door, the way they do in a library or a forest. The clock was taken down years ago because its ticking was the loudest thing in the room.',
      'On the shelf are notebooks left by visitors: pressed leaves, half-finished letters, a list of birds heard but not seen. A door at the back leads to the old archive, which has been closed for as long as anyone remembers. People try the handle anyway.',
      'Stay as long as you need. Leave the chair the way you found it.',
    ],
    links: [
      ['papertrail.zz', 'Read the paper trail'],
      ['closed-archive.zz', 'Try the closed archive'],
    ],
  },
  {
    id: 108,
    address: 'windowseat.zz',
    title: 'The Window Seat',
    author: 'Oren Bell',
    paragraphs: [
      'From this window, the same lane looks different in every kind of weather. The seat is wide enough for a notebook, a cup, and the useful habit of looking up.',
      'Mornings, the lane is fog and the sound of bicycles. By noon it has turned into a row of doors, a postbox, and a cat that owns the low wall. In rain, the window becomes a weather report of its own, and I copy it out for the [[weatherdesk.zz|weather desk]].',
      'I keep a list of things seen from this seat: a kite caught in the plane tree for nine days, a man carrying a ladder in the wrong direction, the first evening the lamps came on in autumn.',
      'Sit long enough and the lane stops being a view and becomes a neighbourhood.',
    ],
    links: [
      ['nightgarden.zz', 'Visit the night garden'],
      ['weatherdesk.zz', "Compare today's observations"],
    ],
  },
  {
    id: 109,
    address: 'papertrail.zz',
    title: 'Keeping a Paper Trail',
    author: 'Mara Fen',
    paragraphs: [
      'A paper trail can be a record of small kindnesses: a borrowed pencil returned, a path swept clear, or a note left for the next person who comes looking.',
      'This is where the [[maproom.zz|map room]] keeps its records: who drew which path, which bench was added when, who noticed the footbridge was missing a plank. Every entry is in pencil, because the map changes and the record should be honest about that.',
      'Some favourites from the ledger: "returned the lantern keeper\'s log to the weather desk, with thanks"; "added a bench on the window seat lane"; "looked for the observatory again, found only the hill."',
      'If you add something to the small web, leave a line here too. A trail is only useful if people keep walking it.',
    ],
    links: [
      ['lantern.zz', 'Read about the shore lantern'],
      ['windowseat.zz', 'Take a seat by the window'],
    ],
  },
  {
    id: 110,
    address: 'nightgarden.zz',
    title: 'The Night Garden',
    author: 'Oren Bell',
    paragraphs: [
      'After dark, the garden belongs to moths and the soft sound of leaves. The path is short, but it leads to a place where the stars are easy to see.',
      'The beds are planted for evening: white stocks, night-scented phlox, honeysuckle along the wall. In the dark the pale flowers seem to float, and the moths find them long before you do.',
      'There was once a plan for an observatory at the top of the hill. The foundations are still there, and a gate with no fence around it. People still go looking for it, and the stars they find instead are usually enough.',
      'Bring no torch if you can manage. Your eyes will adjust; the garden, and its moths, are counting on it.',
    ],
    links: [
      ['tidepool.zz', 'Return to the tidepool notebook'],
      ['quietroom.zz', 'Find a quiet place to rest'],
      ['missing-observatory.zz', 'Search for the missing observatory'],
    ],
  },
].map((site) => {
  const inlineLinks = (text) =>
    text.replace(
      /\[\[([^|\]]+)\|([^\]]+)\]\]/g,
      (_match, address, label) => `<a href="${address}">${label}</a>`,
    );
  const body = site.paragraphs.map((text) => `<p>${inlineLinks(text)}</p>`).join('');
  const further = site.links
    .map(([address, label]) => `<li><a href="${address}">${label}</a></li>`)
    .join('');
  const rawHtml = `<main><h1>${site.title}</h1>${body}<h2>Further along</h2><ul>${further}</ul><p><em>by ${site.author}</em></p></main>`;
  const html = sanitizeSiteHtml(rawHtml);
  return {
    _id: fixedId(site.id),
    address: site.address,
    title: site.title,
    html,
    author: site.author,
    strippedText: stripHtmlToText(html),
  };
});

const visitEvents = [
  ['Avery Moss', 'tidepool.zz', 0, 'typed'],
  ['Avery Moss', 'lantern.zz', 4, 'link'],
  ['Avery Moss', 'reedbank.zz', 8, 'link'],
  ['Avery Moss', 'weatherdesk.zz', 13, 'link'],
  ['Avery Moss', 'maproom.zz', 18, 'link'],
  ['Avery Moss', 'teahouse.zz', 23, 'link'],
  ['Avery Moss', 'quietroom.zz', 29, 'link'],
  ['Avery Moss', 'papertrail.zz', 35, 'link'],
  ['Avery Moss', 'windowseat.zz', 41, 'link'],
  ['Avery Moss', 'nightgarden.zz', 48, 'link'],
  ['Avery Moss', 'tidepool.zz', 54, 'back'],
  ['Avery Moss', 'unmade-island.zz', 59, 'link'],
  ['Noah Wren', 'maproom.zz', 2, 'typed'],
  ['Noah Wren', 'teahouse.zz', 7, 'link'],
  ['Noah Wren', 'quietroom.zz', 12, 'link'],
  ['Noah Wren', 'papertrail.zz', 20, 'link'],
  ['Noah Wren', 'lantern.zz', 31, 'link'],
  ['Noah Wren', 'weatherdesk.zz', 43, 'link'],
  ['Noah Wren', 'nightgarden.zz', 55, 'forward'],
  ['Iris Vale', 'windowseat.zz', 5, 'typed'],
  ['Iris Vale', 'weatherdesk.zz', 16, 'link'],
  ['Iris Vale', 'reedbank.zz', 27, 'link'],
  ['Iris Vale', 'closed-archive.zz', 38, 'link'],
  ['Theo Lark', 'tidepool.zz', 9, 'typed'],
  ['Theo Lark', 'lantern.zz', 19, 'link'],
  ['Theo Lark', 'tidepool.zz', 34, 'history'],
  ['June Bell', 'nightgarden.zz', 14, 'search'],
  ['June Bell', 'quietroom.zz', 32, 'link'],
  ['June Bell', 'maproom.zz', 50, 'history'],
].map(([userName, address, minute, via], index) => ({
  _id: fixedId(201 + index),
  userId: users.find((user) => user.name === userName)._id,
  address,
  at: new Date(BASE.getTime() + minute * 60 * 1000),
  via,
  found: siteSeeds.some((site) => site.address === address),
}));

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required in backend/.env');
  }

  await mongoose.connect(process.env.MONGO_URI);

  try {
    await Promise.all([User.init(), Site.init(), Visit.init()]);

    if (RESET) {
      await Promise.all([
        Visit.deleteMany({}),
        Site.deleteMany({}),
        User.deleteMany({}),
      ]);
      console.log('Reset: removed all people, sites and visits.');
    }

    for (const user of users) {
      await User.updateOne(
        { _id: user._id },
        {
          $set: { name: user.name },
          $setOnInsert: { createdAt: BASE, updatedAt: BASE },
        },
        { upsert: true, timestamps: false },
      );
    }

    for (const site of siteSeeds) {
      const { _id, ...siteFields } = site;
      await Site.updateOne(
        { address: site.address },
        {
          $set: siteFields,
          $setOnInsert: { _id, createdAt: BASE, updatedAt: BASE },
        },
        { upsert: true, timestamps: false },
      );
    }

    for (const visit of visitEvents) {
      await Visit.updateOne({ _id: visit._id }, { $set: visit }, { upsert: true });
    }

    console.log(
      `Seeded ${users.length} people, ${siteSeeds.length} sites, and ${visitEvents.length} visits.`,
    );
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  console.error('Failed to seed the database:', error);
  process.exitCode = 1;
});
