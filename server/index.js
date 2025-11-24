const dns = require("dns");
dns.setDefaultResultOrder("ipv4first");
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config();

// Import routes
const barangRoutes = require('./routes/barangRoutes');
const peminjamanRoutes = require('./routes/peminjamanRoutes');
const adminRoutes = require('./routes/adminRoutes');
const uploadRoutes = require('./routes/uploadRoutes');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files (untuk foto yang diupload) - only when running locally or explicitly enabled
if (process.env.NODE_ENV === 'development' || process.env.USE_LOCAL_UPLOADS === 'true') {
  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
}

// Health check
app.get('/', (req, res) => {
  res.json({ 
    message: 'TKJ Peminjaman API Server',
    status: 'running',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/barang', barangRoutes);
app.use('/api/peminjaman', peminjamanRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
  });
});

// If this file is run directly (local dev), start the server. In serverless environments
// (like Vercel) we export the app and let the platform handle the HTTP lifecycle.
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📁 Environment: ${process.env.NODE_ENV}`);
    const dbInfo = process.env.DATABASE_URL 
      ? `postgres://${process.env.DATABASE_URL.split('@')[1]}` 
      : `${process.env.DB_NAME}@${process.env.DB_HOST}`;
    console.log(`🗄️  Database: ${dbInfo}`);
  });
}

module.exports = app;
