import multer from 'multer';

function supportedStatement(file) {
  const isPdf = /\.pdf$/i.test(file.originalname);
  const isCsv = /\.csv$/i.test(file.originalname);
  const isBinary = file.mimetype === 'application/octet-stream' || !file.mimetype;
  return (isPdf && (file.mimetype === 'application/pdf' || isBinary))
    || (isCsv && (file.mimetype === 'text/csv' || isBinary));
}

export const statementUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    if (supportedStatement(file)) {
      return cb(null, true);
    }

    const error = new Error('Choose a PDF or CSV file.');
    error.status = 415;
    error.code = 'UNSUPPORTED_FILE_TYPE';
    return cb(error);
  },
});
