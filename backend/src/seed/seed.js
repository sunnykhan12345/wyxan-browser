import 'dotenv/config';

import mongoose from 'mongoose';
import {
  sanitizeSiteHtml,
  stripHtmlToText,
} from '../common/sanitize-html.js';
import Site from '../sites/site.model.js';
import User from '../users/user.model.js';
import Visit from '../visits/visit.model.js';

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

const siteSeeds = [
  {
    id: 101,
    address: 'tidepool.zz',
    title: 'The Tidepool Notebook',
    author: 'Mara Fen',
    text: 'At low tide, the pools keep small pieces of the sky. A patient visitor can watch clouds pass twice: once overhead and once among the stones. We return here to notice what a hurried walk misses.',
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
    text: 'The old lantern does not brighten the whole coast. It gives one safe circle to whoever is standing nearby, and lets the dark remain a place rather than a problem.',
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
    text: 'A ribbon of reeds bends in the same direction as the wind, though each stem makes its own small decision. In spring, their rustling is quieter than rain and lasts much longer.',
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
    text: 'This desk keeps observations, not predictions. A row of pencil marks records the morning fog, the afternoon clearing, and the moment everyone stopped checking the sky.',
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
    text: 'A map is an invitation to get pleasantly lost. This one marks benches, footbridges, and places where the path becomes a question instead of an instruction.',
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
    text: 'Tea cools at its own pace. The teahouse keeps a kettle ready for walkers, mapmakers, and anyone who needs a quiet pause before choosing which path to take next.',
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
    text: 'Quiet is something we make together. Here, the windows face a garden and the chairs are set far enough apart for each visitor to keep a little space of their own.',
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
    text: 'From this window, the same lane looks different in every kind of weather. The seat is wide enough for a notebook, a cup, and the useful habit of looking up.',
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
    text: 'A paper trail can be a record of small kindnesses: a borrowed pencil returned, a path swept clear, or a note left for the next person who comes looking.',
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
    text: 'After dark, the garden belongs to moths and the soft sound of leaves. The path is short, but it leads to a place where the stars are easy to see.',
    links: [
      ['tidepool.zz', 'Return to the tidepool notebook'],
      ['quietroom.zz', 'Find a quiet place to rest'],
      ['missing-observatory.zz', 'Search for the missing observatory'],
    ],
  },
].map((site) => {
  const rawHtml = `<main><h1>${site.title}</h1><p>${site.text}</p><ul>${site.links
    .map(([address, label]) => `<li><a href="${address}">${label}</a></li>`)
    .join('')}</ul></main>`;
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
