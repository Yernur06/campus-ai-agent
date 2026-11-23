import cors from "cors";
import express, {
  type ErrorRequestHandler,
  type RequestHandler,
} from "express";

type EventItem = { id: number; title: string; seats: number };

const events: EventItem[] = [
  { id: 1, title: "SQL Workshop", seats: 20 },
  { id: 2, title: "AppStorm Meetup", seats: 35 },
];

const app = express();

const requestLogger: RequestHandler = (req, res, next) => {
  const startedAt = Date.now();
  res.on("finish", () => {
    console.log(
      `${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - startedAt}ms`,
    );
  });
  next();
};

app.use(requestLogger);
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/events", (_req, res) => {
  res.status(200).json(events);
});

app.get("/events/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const event = events.find((item) => item.id === id);
  if (!event) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  res.status(200).json(event);
});

app.post("/events", (req, res) => {
  const body: unknown = req.body;
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    res.status(400).json({ error: "Invalid event" });
    return;
  }

  const { title, seats } = body as Record<string, unknown>;
  if (
    typeof title !== "string" ||
    title.trim().length === 0 ||
    typeof seats !== "number" ||
    !Number.isInteger(seats) ||
    seats < 0
  ) {
    res.status(400).json({ error: "Invalid event" });
    return;
  }

  const event: EventItem = {
    id: Math.max(0, ...events.map((item) => item.id)) + 1,
    title: title.trim(),
    seats,
  };
  events.push(event);
  res.status(201).json(event);
});

app.delete("/events/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const eventIndex = events.findIndex((item) => item.id === id);
  if (eventIndex === -1) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  events.splice(eventIndex, 1);
  res.status(204).send();
});

const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === 400 &&
    "type" in error &&
    error.type === "entity.parse.failed"
  ) {
    res.status(400).json({ error: "Invalid JSON" });
    return;
  }

  res.status(500).json({ error: "Server error" });
};

app.use(errorHandler);

const port = Number(process.env.PORT ?? 3000);
app.listen(port, "0.0.0.0", () => {
  console.log(`API on port ${port}`);
});
