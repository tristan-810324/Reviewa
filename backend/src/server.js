// Entry point ng backend. Patakbuhin: npm run dev (o npm start)
import { createApp } from "./app.js";
import { config } from "./config.js";

if (!config.sessionSecret) {
  throw new Error("SESSION_SECRET is missing. Add SESSION_SECRET to your .env file.");
}

createApp().listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
});
