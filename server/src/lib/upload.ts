import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";

export const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");
export const DOCUMENTS_DIR = path.join(UPLOAD_DIR, "documents");
export const IMPORTS_DIR = path.join(UPLOAD_DIR, "imports");

for (const dir of [DOCUMENTS_DIR, IMPORTS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

function makeStorage(destDir: string) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, destDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `${randomUUID()}${ext}`);
    },
  });
}

export const documentUpload = multer({
  storage: makeStorage(DOCUMENTS_DIR),
  limits: { fileSize: 25 * 1024 * 1024 },
});

export const importUpload = multer({
  storage: makeStorage(IMPORTS_DIR),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/\.(xlsx|xls)$/i.test(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error("Only .xlsx/.xls files are supported"));
    }
  },
});
