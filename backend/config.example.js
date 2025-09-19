// Copy this file to config.js and fill in your actual values
module.exports = {
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || 'your-firebase-project-id',
    privateKey: process.env.FIREBASE_PRIVATE_KEY || 'your-firebase-private-key',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || 'your-firebase-client-email'
  },
  server: {
    port: process.env.PORT || 5000,
    nodeEnv: process.env.NODE_ENV || 'development',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000'
  },
  customerio: {
    apiKey: process.env.CUSTOMERIO_API_KEY || 'your-customerio-api-key',
    siteId: process.env.CUSTOMERIO_SITE_ID || 'your-customerio-site-id'
  }
};
