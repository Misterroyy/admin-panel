require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3004;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Import middleware
const { authenticateAdmin } = require('./middleware/auth');

// Import routes
const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const usersRoutes = require('./routes/usersRoutes');
const productsRoutes = require('./routes/productsRoutes');
const ordersRoutes = require('./routes/ordersRoutes');
const businessesRoutes = require('./routes/businessesRoutes');
const locationsRoutes = require('./routes/locationsRoutes');
const categoriesRoutes = require('./routes/categoriesRoutes');
const bannersRoutes = require('./routes/bannersRoutes');
const businessCategoriesRoutes = require('./routes/businessCategoriesRoutes');
const areaBusinessesRoutes = require('./routes/areaBusinessesRoutes');

// Public routes (no authentication required)
app.use('/api/v1/admin', authRoutes);

// Protected routes (authentication required)
app.use('/api/v1/admin/dashboard', authenticateAdmin, dashboardRoutes);
app.use('/api/v1/admin/users', authenticateAdmin, usersRoutes);
app.use('/api/v1/admin/products', authenticateAdmin, productsRoutes);
app.use('/api/v1/admin/orders', authenticateAdmin, ordersRoutes);
app.use('/api/v1/admin/businesses', authenticateAdmin, businessesRoutes);
app.use('/api/v1/admin', authenticateAdmin, locationsRoutes);
app.use('/api/v1/admin/categories', authenticateAdmin, categoriesRoutes);
app.use('/api/v1/admin/business-categories', authenticateAdmin, businessCategoriesRoutes);
app.use('/api/v1/admin/banners', authenticateAdmin, bannersRoutes);
app.use('/api/v1/area-businesses', authenticateAdmin, areaBusinessesRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Admin Panel API is running',
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: err.message
  });
});

// Test database connection and start server
const startServer = async () => {
  try {
    // Test database connection
    const connection = await db.getConnection();
    console.log('✅ Database connected successfully');
    connection.release();

    // Start server
    app.listen(PORT, () => {
      console.log(`🔧 Admin Panel Server running on port ${PORT}`);
      console.log(`📊 Dashboard: http://localhost:${PORT}/api/v1/admin/dashboard`);
      console.log(`🔐 Login: http://localhost:${PORT}/api/v1/admin/login`);
      console.log(`🌍 Cities API: http://localhost:${PORT}/api/v1/admin/cities`);
      console.log(`📍 Locations API: http://localhost:${PORT}/api/v1/admin/locations`);
    });
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    console.error('Please check your database credentials in .env file');
    process.exit(1);
  }
};

startServer();

module.exports = app;
