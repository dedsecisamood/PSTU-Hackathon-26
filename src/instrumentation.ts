/**
 * Runs once when the server starts. Opens the database (running migrations)
 * and, if ADMIN_EMAIL / ADMIN_PASSWORD are set and that admin doesn't exist
 * yet, creates it. After the first start you can remove ADMIN_PASSWORD from .env.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { bootstrap } = await import("./lib/bootstrap");
  await bootstrap().catch((e) => console.error("Startup check failed:", e));
}
