import "server-only";
import { createHash } from "node:crypto";
import { ClientSecretCredential } from "@azure/identity";
import { BlobServiceClient, type ContainerClient } from "@azure/storage-blob";

let containerClient: ContainerClient | undefined;

export function uploads() {
  if (containerClient) return containerClient;
  const { AZURE_STORAGE_ACCOUNT, AZURE_STORAGE_TENANT_ID, AZURE_STORAGE_CLIENT_ID, AZURE_STORAGE_CLIENT_SECRET } = process.env;
  const container = process.env.AZURE_STORAGE_CONTAINER ?? "uploads";
  const localConnection = process.env.AZURE_STORAGE_CONNECTION_STRING;

  if (AZURE_STORAGE_ACCOUNT && AZURE_STORAGE_TENANT_ID && AZURE_STORAGE_CLIENT_ID && AZURE_STORAGE_CLIENT_SECRET) {
    containerClient = new BlobServiceClient(
      `https://${AZURE_STORAGE_ACCOUNT}.blob.core.windows.net`,
      new ClientSecretCredential(AZURE_STORAGE_TENANT_ID, AZURE_STORAGE_CLIENT_ID, AZURE_STORAGE_CLIENT_SECRET),
    ).getContainerClient(container);
    return containerClient;
  }
  if (process.env.NODE_ENV === "development" && localConnection) {
    containerClient = BlobServiceClient.fromConnectionString(localConnection).getContainerClient(container);
    return containerClient;
  }
  throw new Error("Missing Azure Blob Storage configuration");
}

export function blobName(userId: string, id: string) {
  const prefix = createHash("sha256").update(userId).digest("hex");
  return `${prefix}/${id}`;
}
