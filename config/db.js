const dns = require('dns')
const mongoose = require('mongoose')

const SRV_DNS_ERROR_CODES = new Set(['ECONNREFUSED', 'ETIMEOUT', 'ESERVFAIL', 'ENOTFOUND'])

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI
  if (!mongoUri || !String(mongoUri).trim()) {
    throw new Error('MONGO_URI environment variable is not set')
  }

  try {
    await mongoose.connect(mongoUri)
    console.log('Connected To Database')
  } catch (err) {
    const isSrvLookupFailure =
      mongoUri.startsWith('mongodb+srv://') &&
      (SRV_DNS_ERROR_CODES.has(err?.code) || /querySrv/i.test(err?.message || ''))

    if (isSrvLookupFailure) {
      console.warn(
        `MongoDB SRV DNS lookup failed (${err.message}). Retrying with public DNS resolvers...`
      )
      try {
        dns.setServers(['8.8.8.8', '1.1.1.1'])
        await mongoose.connect(mongoUri)
        console.log('Connected To Database')
        return
      } catch (retryErr) {
        console.error('Failed to connect with MongoDB:', retryErr.message)
        throw retryErr
      }
    }

    console.error('Failed to connect with MongoDB:', err.message)
    throw err
  }
}

module.exports = connectDB
