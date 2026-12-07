import "dotenv/config";
import { createApp } from "./app.js";

const port = Number(process.env.PORT || 4000);
const host = process.env.HOST || "0.0.0.0";

const app = createApp();
app.listen(port, host, () => {
  console.info(`HOROLOGY backend listening on http://${host === "0.0.0.0" ? "localhost" : host}:${port}`);
});
