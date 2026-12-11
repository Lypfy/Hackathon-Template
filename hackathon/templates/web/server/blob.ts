import "server-only";
import { createHash } from "node:crypto";
import { ManagedIdentityCredential } from "@azure/identity";
import { BlobServiceClient } from "@azure/storage-blob";

export function uploads() {
  const account = process.env.AZURE_STORAGE_ACCOUNT;
  const localConnection = process.env.AZURE_STORAGE_CONNECTION_STRING;
  const container = process.env.AZURE_STORAGE_CONTAINER ?? "uploads";

  if (account) {
    return new BlobServiceClient(
      `https://${account}.blob.core.windows.net`, new ManagedIdentityCredential()
    ).getContainerClient(container);
  }
  if (!process.env.WEBSITE_SITE_NAME && localConnection) {
    return BlobServiceClient.fromConnectionString(localConnection).getContainerClient(container);
  }
  throw new Error("Missing Azure Blob Storage configuration");
}

export function blobName(userId: string, id: string) {
  const prefix = createHash("sha256").update(userId).digest("hex");
  return `${prefix}/${id}`;
}
