import { parseCsv, parsePdf } from '../services/statementParser.js';

export async function uploadStatement(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ ok: false, message: 'Please upload a PDF or CSV file' });

    const isPdf = req.file.mimetype === 'application/pdf' || /\.pdf$/i.test(req.file.originalname);
    let rows;
    try {
      rows = isPdf ? await parsePdf(req.file.buffer) : await parseCsv(req.file.buffer);
    } catch (cause) {
      if (cause.status === 413) return next(cause);
      const error = new Error('The statement could not be parsed. Check that the selected file is a valid PDF or CSV statement.', { cause });
      error.status = 422;
      error.code = 'STATEMENT_PARSE_FAILED';
      return next(error);
    }

    if (!rows.length) {
      return res.status(422).json({
        ok: false,
        message: 'No transaction rows were found. Use the documented CSV columns or a text-based PDF statement.',
      });
    }

    return res.json({
      ok: true,
      statement: {
        originalFilename: req.file.originalname,
        fileType: isPdf ? 'pdf' : 'csv',
      },
      rows,
      validCount: rows.filter((row) => row.valid).length,
      invalidCount: rows.filter((row) => !row.valid).length,
    });
  } catch (error) {
    return next(error);
  }
}
