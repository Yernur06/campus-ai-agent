# Campus Events Server

A standalone, in-memory Express API for the lab work. Data resets whenever the
server restarts. This folder has its own npm dependencies and is not part of the
pnpm workspace.

## Install and run

```sh
npm install
npm run dev
```

The server listens on `0.0.0.0:3000` by default. Set `PORT` to use another port.
For example, to build and run the compiled server:

```sh
npm run build
npm start
```

## Test endpoints with curl

With the server running at `http://localhost:3000`:

```sh
# Health check
curl -i http://localhost:3000/health

# List all events
curl -i http://localhost:3000/events

# Get an event (use 1 for an initial event)
curl -i http://localhost:3000/events/1

# Invalid ID (400) and missing event (404)
curl -i http://localhost:3000/events/0
curl -i http://localhost:3000/events/999

# Create an event (201)
curl -i -X POST http://localhost:3000/events \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"TypeScript Lab\",\"seats\":12}"

# Invalid event (400)
curl -i -X POST http://localhost:3000/events \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"  \",\"seats\":-1}"

# Malformed JSON (400)
curl -i -X POST http://localhost:3000/events \
  -H "Content-Type: application/json" \
  -d "{"

# Delete an event (204 with an empty body)
curl -i -X DELETE http://localhost:3000/events/2

# Delete a missing event (404)
curl -i -X DELETE http://localhost:3000/events/999
```
