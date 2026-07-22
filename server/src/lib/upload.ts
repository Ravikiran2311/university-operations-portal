import multer from "multer";

// Serverless functions (Vercel) have no persistent/shared filesystem, so
// uploads are held in memory for the duration of the request and handed off
// to Supabase Storage (documents) or parsed directly (Excel imports) —
// nothing is ever written to local disk.
const storage = multer.memoryStorage();

export const documentUpload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
});

export const importUpload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/\.(xlsx|xls)$/i.test(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error("Only .xlsx/.xls files are supported"));
    }
  },
});
