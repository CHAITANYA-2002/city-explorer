import { existsSync } from "fs";

// Import this first so .env values are set before any other module reads them.
// Variables already set in the real environment win over the file.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}
