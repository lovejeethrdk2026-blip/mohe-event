import multer from 'multer'
import { config } from '../config.js'

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function notFound(req, res) {
  res.status(404).json({ error: 'Not found' })
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    const messages = {
      LIMIT_FILE_SIZE: 'Image is too large.',
      LIMIT_FILE_COUNT: 'Too many files in one upload.',
      LIMIT_UNEXPECTED_FILE: 'Unexpected file field.',
    }
    if (err.code === 'LIMIT_FILE_SIZE' && err.field === 'video') {
      messages.LIMIT_FILE_SIZE = `Video is too large. The limit is ${config.maxVideoMb} MB.`
    }
    return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: messages[err.code] || err.message })
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON body.' })
  }
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message })
  }
  console.error(err)
  res.status(500).json({ error: 'Something went wrong on the server.' })
}
