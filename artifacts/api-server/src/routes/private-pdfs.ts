import { Router, type IRouter } from "express";
import {
  CompletePdfUploadBody,
  CompletePdfUploadResponse,
  RequestPdfDownloadUrlBody,
  RequestPdfDownloadUrlResponse,
  RequestPdfUploadUrlBody,
  RequestPdfUploadUrlResponse,
} from "@workspace/api-zod";
import {
  InvalidPdfObjectError,
  ObjectAccessDeniedError,
  ObjectNotFoundError,
  privatePdfStorage,
} from "../lib/private-pdf-storage";
import { requireUserId } from "./auth";

const MAX_PDF_BYTES = 50 * 1024 * 1024;
const router: IRouter = Router();

router.post("/storage/pdfs/upload-url", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const parsed = RequestPdfUploadUrlBody.safeParse(req.body);
  if (
    !parsed.success ||
    !parsed.data.fileName.toLowerCase().endsWith(".pdf") ||
    parsed.data.size > MAX_PDF_BYTES
  ) {
    res.status(400).json({ error: "Choose a PDF file under 50 MB." });
    return;
  }

  try {
    const response = RequestPdfUploadUrlResponse.parse(
      await privatePdfStorage.createUploadUrl(userId),
    );
    res.json(response);
  } catch (error) {
    req.log.error({ err: error }, "Could not create a private PDF upload URL");
    res.status(503).json({ error: "Private PDF storage is not available." });
  }
});

router.post("/storage/pdfs/complete", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const parsed = CompletePdfUploadBody.safeParse(req.body);
  if (
    !parsed.success ||
    !parsed.data.fileName.toLowerCase().endsWith(".pdf") ||
    parsed.data.size > MAX_PDF_BYTES
  ) {
    res.status(400).json({ error: "The uploaded PDF details are invalid." });
    return;
  }

  try {
    await privatePdfStorage.completeUpload({
      objectPath: parsed.data.objectPath,
      userId,
      expectedSize: parsed.data.size,
    });
    res.json(
      CompletePdfUploadResponse.parse({
        objectPath: parsed.data.objectPath,
        fileName: parsed.data.fileName,
        contentType: parsed.data.contentType,
      }),
    );
  } catch (error) {
    if (error instanceof ObjectAccessDeniedError) {
      res.status(403).json({ error: "That PDF does not belong to your account." });
      return;
    }
    if (error instanceof ObjectNotFoundError) {
      res.status(404).json({ error: "The uploaded PDF could not be found." });
      return;
    }
    if (error instanceof InvalidPdfObjectError) {
      res.status(400).json({ error: "The uploaded file is not a valid PDF upload." });
      return;
    }
    req.log.error({ err: error }, "Could not confirm a private PDF upload");
    res.status(503).json({ error: "Private PDF storage is not available." });
  }
});

router.post("/storage/pdfs/download-url", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const parsed = RequestPdfDownloadUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "The PDF path is invalid." });
    return;
  }

  try {
    const response = RequestPdfDownloadUrlResponse.parse({
      downloadURL: await privatePdfStorage.createDownloadUrl(
        parsed.data.objectPath,
        userId,
      ),
    });
    res.json(response);
  } catch (error) {
    if (error instanceof ObjectAccessDeniedError) {
      res.status(403).json({ error: "That PDF does not belong to your account." });
      return;
    }
    if (error instanceof ObjectNotFoundError) {
      res.status(404).json({ error: "The PDF could not be found." });
      return;
    }
    req.log.error({ err: error }, "Could not create a private PDF download URL");
    res.status(503).json({ error: "Private PDF storage is not available." });
  }
});

export default router;
