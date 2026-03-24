const db = require('../knexfile');
const knex = require('knex')(db.development);
const bcrypt = require('bcrypt');

// Get all users with pagination and filters
const getUsers = async (req, res) => {
  try {
    const { limit = 10, offset = 0, search, role, city_id, location_id } = req.query;

    let query = knex('users')
      .leftJoin('cities', 'users.city_id', 'cities.id')
      .leftJoin('locations', 'users.location_id', 'locations.id')
      .select(
        'users.*',
        'cities.name as city_name',
        'locations.name as location_name'
      );

    // Apply filters
    if (search) {
      query = query.where(function() {
        this.where('users.name', 'like', `%${search}%`)
          .orWhere('users.email', 'like', `%${search}%`)
          .orWhere('users.phone', 'like', `%${search}%`);
      });
    }

    if (role) {
      query = query.where('users.role', role);
    }

    if (city_id) {
      query = query.where('users.city_id', city_id);
    }

    if (location_id) {
      query = query.where('users.location_id', location_id);
    }

    // Get total count
    const countQuery = query.clone().clearSelect().count('users.id as count').first();
    const { count } = await countQuery;

    // Get paginated results
    const users = await query
      .limit(parseInt(limit))
      .offset(parseInt(offset))
      .orderBy('users.created_at', 'desc');

    res.json({
      success: true,
      users,
      pagination: {
        total: parseInt(count),
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch users',
      message: error.message
    });
  }
};

// Create new user
const createUser = async (req, res) => {
  try {
    const { name, email, phone, password, role, city_id, location_id } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        error: 'Name, email, password, and role are required'
      });
    }

    // Check if email already exists
    const existingUser = await knex('users').where('email', email).first();
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'Email already exists'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
    const [userId] = await knex('users').insert({
      name,
      email,
      phone: phone || null,
      password: hashedPassword,
      role,
      city_id: city_id || null,
      location_id: location_id || null,
      created_at: knex.fn.now(),
      updated_at: knex.fn.now()
    });

    res.json({
      success: true,
      userId,
      message: 'User created successfully'
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create user',
      message: error.message
    });
  }
};

// Update user
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, role, city_id, location_id, password } = req.body;

    const updateData = {
      name,
      email,
      phone: phone || null,
      role,
      city_id: city_id || null,
      location_id: location_id || null,
      updated_at: knex.fn.now()
    };

    // If password is provided, hash it
    if (password) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    await knex('users').where('id', id).update(updateData);

    res.json({
      success: true,
      message: 'User updated successfully'
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user',
      message: error.message
    });
  }
};

// Delete user
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    await knex('users').where('id', id).delete();

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete user',
      message: error.message
    });
  }
};

module.exports = {
  getUsers,
  createUser,
  updateUser,
  deleteUser
};
