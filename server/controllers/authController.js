const db = require('../knexfile');
const knex = require('knex')(db.development);
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// Admin login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required'
      });
    }

    // Find admin user
    const admin = await knex('users')
      .where('email', email)
      .where('role', 'admin')
      .first();

    if (!admin) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Verify password
    let passwordMatch = false;
    if (admin.password.startsWith('$2b$') || admin.password.startsWith('$2a$')) {
      passwordMatch = await bcrypt.compare(password, admin.password);
    } else {
      passwordMatch = password === admin.password;
    }

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { adminId: admin.id, email: admin.email },
      process.env.JWT_SECRET || 'admin-secret-key-2024',
      { expiresIn: '24h' }
    );

    // Return admin data without password
    const { password: _, ...adminWithoutPassword } = admin;

    res.json({
      success: true,
      token,
      admin: adminWithoutPassword
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      message: error.message
    });
  }
};

// Verify token
const verifyToken = async (req, res) => {
  try {
    const admin = await knex('users')
      .where('id', req.adminId)
      .where('role', 'admin')
      .first();

    if (!admin) {
      return res.status(401).json({
        success: false,
        error: 'Admin not found'
      });
    }

    const { password: _, ...adminWithoutPassword } = admin;

    res.json({
      success: true,
      admin: adminWithoutPassword
    });
  } catch (error) {
    console.error('Token verification error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      message: error.message
    });
  }
};

module.exports = {
  login,
  verifyToken
};
