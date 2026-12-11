import "server-only";

export function currentUser(request: Request) {
  if (process.env.WEBSITE_SITE_NAME && process.env.AUTH_MODE === "entra") {
    const id = request.headers.get("x-ms-client-principal-id");
    if (request.headers.get("x-ms-client-principal-idp") !== "aad" || !id) return null;
    return { id: `entra:${id}`, name: request.headers.get("x-ms-client-principal-name") ?? "Microsoft Entra" };
  }
  if (process.env.NODE_ENV === "development" && !process.env.WEBSITE_SITE_NAME && process.env.AUTH_MODE === "local") {
    return { id: "local:developer", name: "Tài khoản thử local" };
  }
  return null;
}

export function checkWrite(request: Request) {
  return request.headers.get("x-app-request") === "1";
}
