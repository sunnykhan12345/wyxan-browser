# The Small Web Browser

Needs Node.js 20+ and MongoDB running locally. `backend/.env`:

```
MONGO_URI=mongodb://127.0.0.1:27017/wyxan_browser
PORT=5000
```

```bash
# install
npm --prefix backend install
npm --prefix frontend install

# seed (repeatable, no duplicates)
npm --prefix backend run seed
# or: reset to exactly the seeded web
npm --prefix backend run seed:reset

# run (two terminals)
npm --prefix backend start          # API  -> http://localhost:5000
npm --prefix frontend run dev       # app  -> http://localhost:3000

# tests
npm --prefix backend test
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run build
```
