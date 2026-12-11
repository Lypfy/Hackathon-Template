import { currentUser } from "@/server/auth";

export async function GET(request: Request) {
  const user = currentUser(request);
  return Response.json({
    user: user ? { name: user.name } : null,
    entraEnabled: Boolean(process.env.WEBSITE_SITE_NAME && process.env.AUTH_MODE === "entra"),
  }, { headers: { "Cache-Control": "no-store" } });
}
