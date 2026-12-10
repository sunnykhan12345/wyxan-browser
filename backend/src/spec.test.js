import 'dotenv/config';

import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import app from './app.js';
import Site from './sites/site.model.js';
import User from './users/user.model.js';
import Visit from './visits/visit.model.js';

let server;
let baseUrl;
const createdAddresses = [];
const createdVisitIds = [];

test.before(async () => {
  assert.ok(process.env.MONGO_URI, 'MONGO_URI is required in backend/.env');
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.init(), Site.init(), Visit.init()]);

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const addressInfo = server.address();
      baseUrl = `http://127.0.0.1:${addressInfo.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (createdVisitIds.length > 0) {
    await Visit.deleteMany({ _id: { $in: createdVisitIds } });
  }
  if (createdAddresses.length > 0) {
    await Site.deleteMany({ address: { $in: createdAddresses } });
  }
  await new Promise((resolve) => server?.close(resolve) ?? resolve());
  await mongoose.disconnect();
});

test('GET /users returns deterministic seeded people', async () => {
  const res = await fetch(`${baseUrl}/users`);
  assert.equal(res.status, 200);
  const users = await res.json();
  assert.ok(Array.isArray(users));
  assert.equal(users.length, 5);
  assert.deepEqual(
    users.map((u) => u.name),
    ['Avery Moss', 'Iris Vale', 'June Bell', 'Noah Wren', 'Theo Lark'],
  );
});

test('GET /sites/resolve normalizes valid addresses and returns 404 for nowhere', async () => {
  const okRes = await fetch(
    `${baseUrl}/sites/resolve?address=${encodeURIComponent('HTTPS://TIDEPOOL.ZZ/')}`,
  );
  assert.equal(okRes.status, 200);
  const site = await okRes.json();
  assert.equal(site.address, 'tidepool.zz');
  assert.equal(site.title, 'The Tidepool Notebook');
  assert.match(site.html, /href="\/\?address=lantern\.zz&amp;via=link"/);

  const nowhereRes = await fetch(
    `${baseUrl}/sites/resolve?address=unmade-island.zz`,
  );
  assert.equal(nowhereRes.status, 404);

  const badRes = await fetch(
    `${baseUrl}/sites/resolve?address=${encodeURIComponent('tidepool.zz/subpath')}`,
  );
  assert.equal(badRes.status, 400);
});

test('GET /search finds sites by body prose across the whole web', async () => {
  const res = await fetch(`${baseUrl}/search?q=moths`);
  assert.equal(res.status, 200);
  const results = await res.json();
  assert.ok(results.some((item) => item.address === 'nightgarden.zz'));

  const proseRes = await fetch(`${baseUrl}/search?q=kettle`);
  assert.equal(proseRes.status, 200);
  const proseResults = await proseRes.json();
  assert.ok(proseResults.some((item) => item.address === 'teahouse.zz'));
});

test('POST /sites sanitizes untrusted HTML, enforces unique address, and indexes body for search', async () => {
  const testAddress = `qa-sandbox-${Date.now()}.zz`;
  createdAddresses.push(testAddress);

  const createRes = await fetch(`${baseUrl}/sites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      address: `HTTPS://${testAddress.toUpperCase()}/`,
      title: 'QA Harbor Log',
      author: 'Avery Moss',
      html:
        '<main><h1 onclick="alert(1)">Harbor Notes</h1>' +
        '<script>window.top.location="https://evil.test"</script>' +
        '<style>body{display:none}</style>' +
        '<p>Unique keyword barnaclelight lives in the prose.</p>' +
        '<a href="tidepool.zz">Walk to tidepool</a>' +
        '<a href="javascript:alert(2)">Bad link</a>' +
        '<iframe src="https://evil.test"></iframe></main>',
    }),
  });

  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.equal(created.address, testAddress);
  assert.doesNotMatch(
    created.html,
    /<script|<style|<iframe|onclick|javascript:|evil\.test/i,
  );
  assert.match(created.html, /href="\/\?address=tidepool\.zz&amp;via=link"/);
  assert.match(created.html, /<span>Bad link<\/span>/);

  const dupRes = await fetch(`${baseUrl}/sites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      address: testAddress,
      title: 'Duplicate',
      author: 'Avery Moss',
      html: '<p>Duplicate</p>',
    }),
  });
  assert.equal(dupRes.status, 409);

  const searchRes = await fetch(`${baseUrl}/search?q=barnaclelight`);
  assert.equal(searchRes.status, 200);
  const searchResults = await searchRes.json();
  assert.equal(searchResults.length, 1);
  assert.equal(searchResults[0].address, testAddress);
});

test('POST /visits and GET /history record per-person visits including 404 nowhere visits', async () => {
  const usersRes = await fetch(`${baseUrl}/users`);
  const users = await usersRes.json();
  const theo = users.find((u) => u.name === 'Theo Lark');
  assert.ok(theo);

  const v1Res = await fetch(`${baseUrl}/visits`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: theo._id,
      address: 'unmade-island.zz',
      via: 'link',
    }),
  });
  assert.equal(v1Res.status, 201);
  const v1 = await v1Res.json();
  createdVisitIds.push(v1._id);
  assert.equal(v1.found, false);

  const historyRes = await fetch(`${baseUrl}/history?userId=${theo._id}`);
  assert.equal(historyRes.status, 200);
  const history = await historyRes.json();
  assert.equal(history[0].address, 'unmade-island.zz');
  assert.equal(history[0].found, false);
  assert.equal(history[0].via, 'link');
});
