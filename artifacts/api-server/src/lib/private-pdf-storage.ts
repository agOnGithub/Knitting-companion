import { randomUUID } from "node:crypto";
import { File, Storage } from "@google-cloud/storage";

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";
const ACL_POLICY_METADATA_KEY = "custom:aclPolicy";
const MAX_PDF_BYTES = 50 * 1024 * 1024;

export const objectStorageClient = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
  }
}

export class ObjectAccessDeniedError extends Error {
  constructor() {
    super("Object access denied");
    this.name = "ObjectAccessDeniedError";
  }
}

export class InvalidPdfObjectError extends Error {
  constructor() {
    super("Uploaded PDF metadata does not match the request");
    this.name = "InvalidPdfObjectError";
  }
}

class PrivatePdfStorage {
  private getPrivateObjectDir(): string {
    const path = process.env.PRIVATE_OBJECT_DIR?.trim();
    if (!path) {
      throw new Error("Private object storage is not configured.");
    }
    return path.replace(/\/+$/, "");
  }

  async createUploadUrl(userId: string): Promise<{
    uploadURL: string;
    objectPath: string;
  }> {
    const encodedUserId = encodeURIComponent(userId);
    const objectId = randomUUID();
    const objectPath = `/objects/uploads/${encodedUserId}/${objectId}`;
    const { bucketName, objectName } = parseStoragePath(
      `${this.getPrivateObjectDir()}/uploads/${encodedUserId}/${objectId}`,
    );

    return {
      uploadURL: await signObjectURL({
        bucketName,
        objectName,
        method: "PUT",
        ttlSec: 900,
      }),
      objectPath,
    };
  }

  async getOwnedPdfFile(objectPath: string, userId: string): Promise<File> {
    this.assertOwnedPath(objectPath, userId);
    const { bucketName, objectName } = parseStoragePath(
      `${this.getPrivateObjectDir()}/${objectPath.slice("/objects/".length)}`,
    );
    const file = objectStorageClient.bucket(bucketName).file(objectName);
    const [exists] = await file.exists();
    if (!exists) throw new ObjectNotFoundError();
    return file;
  }

  async completeUpload({
    objectPath,
    userId,
    expectedSize,
  }: {
    objectPath: string;
    userId: string;
    expectedSize: number;
  }): Promise<void> {
    const file = await this.getOwnedPdfFile(objectPath, userId);
    const [metadata] = await file.getMetadata();
    if (
      Number(metadata.size) !== expectedSize ||
      metadata.contentType !== "application/pdf" ||
      expectedSize < 1 ||
      expectedSize > MAX_PDF_BYTES
    ) {
      throw new InvalidPdfObjectError();
    }

    await file.setMetadata({
      contentType: "application/pdf",
      cacheControl: "private, no-store",
      metadata: {
        [ACL_POLICY_METADATA_KEY]: JSON.stringify({
          owner: userId,
          visibility: "private",
        }),
      },
    });
  }

  async createDownloadUrl(objectPath: string, userId: string): Promise<string> {
    const file = await this.getOwnedPdfFile(objectPath, userId);
    const [metadata] = await file.getMetadata();
    const storedPolicy = metadata.metadata?.[ACL_POLICY_METADATA_KEY];
    if (typeof storedPolicy !== "string") throw new ObjectAccessDeniedError();

    let policy: unknown;
    try {
      policy = JSON.parse(storedPolicy);
    } catch {
      throw new ObjectAccessDeniedError();
    }
    if (
      !policy ||
      typeof policy !== "object" ||
      (policy as { owner?: unknown }).owner !== userId ||
      (policy as { visibility?: unknown }).visibility !== "private" ||
      metadata.contentType !== "application/pdf"
    ) {
      throw new ObjectAccessDeniedError();
    }

    const { bucketName, objectName } = parseStoragePath(
      `${this.getPrivateObjectDir()}/${objectPath.slice("/objects/".length)}`,
    );
    return signObjectURL({
      bucketName,
      objectName,
      method: "GET",
      ttlSec: 300,
    });
  }

  private assertOwnedPath(objectPath: string, userId: string): void {
    const expectedPrefix = `/objects/uploads/${encodeURIComponent(userId)}/`;
    const objectId = objectPath.startsWith(expectedPrefix)
      ? objectPath.slice(expectedPrefix.length)
      : "";
    if (
      !objectId ||
      objectId.includes("/") ||
      objectId === "." ||
      objectId === ".."
    ) {
      throw new ObjectAccessDeniedError();
    }
  }
}

export const privatePdfStorage = new PrivatePdfStorage();

function parseStoragePath(path: string): {
  bucketName: string;
  objectName: string;
} {
  const normalized = path.startsWith("/") ? path.slice(1) : path;
  const [bucketName, ...objectParts] = normalized.split("/");
  const objectName = objectParts.join("/");
  if (!bucketName || !objectName || objectParts.some((part) => !part || part === "..")) {
    throw new Error("Invalid private object storage path.");
  }
  return { bucketName, objectName };
}

async function signObjectURL({
  bucketName,
  objectName,
  method,
  ttlSec,
}: {
  bucketName: string;
  objectName: string;
  method: "GET" | "PUT";
  ttlSec: number;
}): Promise<string> {
  const response = await fetch(`${REPLIT_SIDECAR_ENDPOINT}/object-storage/signed-object-url`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      bucket_name: bucketName,
      object_name: objectName,
      method,
      expires_at: new Date(Date.now() + ttlSec * 1000).toISOString(),
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) {
    throw new Error(`Could not create a private object URL (${response.status}).`);
  }
  const result = (await response.json()) as { signed_url?: unknown };
  if (typeof result.signed_url !== "string" || !result.signed_url) {
    throw new Error("Object storage returned an invalid signed URL.");
  }
  return result.signed_url;
}
