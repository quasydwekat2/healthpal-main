import "./config/env";

import app from "./app";
import { initSchema } from "./config/schema";

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await initSchema();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
})();
