const db = require('../knexfile');
const knex = require('knex')(db.development);

// Get all categories with pagination and filters
const getCategories = async (req, res) => {
  try {
    const { limit = 1000, offset = 0, search, city, location } = req.query;

    let query = knex('categories')
      .leftJoin('cities', 'categories.city_id', 'cities.id')
      .leftJoin('locations', 'categories.location_id', 'locations.id')
      .select(
        'categories.*',
        'cities.name as city_name',
        'locations.name as location_name'
      );

    // Apply filters
    if (search) {
      query = query.where(function() {
        this.where('categories.name', 'like', `%${search}%`)
          .orWhere('categories.description', 'like', `%${search}%`);
      });
    }

    if (city) {
      query = query.where('categories.city_id', city);
    }

    if (location) {
      query = query.where('categories.location_id', location);
    }

    // Get total count
    const countQuery = query.clone().clearSelect().count('categories.id as count').first();
    const { count } = await countQuery;

    // Get paginated results
    const categories = await query
      .limit(parseInt(limit))
      .offset(parseInt(offset))
      .orderBy('categories.name', 'asc');

    res.json({
      success: true,
      categories,
      pagination: {
        total: parseInt(count),
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch categories',
      message: error.message
    });
  }
};

// Create category
const createCategory = async (req, res) => {
  try {
    const { name, description, icon, color, city_id, location_id, seller_id } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Category name is required'
      });
    }

    const [categoryId] = await knex('categories').insert({
      name,
      description: description || null,
      icon: icon || null,
      color: color || null,
      city_id: city_id || null,
      location_id: location_id || null,
      seller_id: seller_id || null,
      created_at: knex.fn.now(),
      updated_at: knex.fn.now()
    });

    res.json({
      success: true,
      categoryId,
      message: 'Category created successfully'
    });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create category',
      message: error.message
    });
  }
};

// Update category
const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, icon, color, city_id, location_id } = req.body;

    await knex('categories')
      .where('id', id)
      .update({
        name,
        description: description || null,
        icon: icon || null,
        color: color || null,
        city_id: city_id || null,
        location_id: location_id || null,
        updated_at: knex.fn.now()
      });

    res.json({
      success: true,
      message: 'Category updated successfully'
    });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update category',
      message: error.message
    });
  }
};

// Delete category
const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    await knex('categories').where('id', id).delete();

    res.json({
      success: true,
      message: 'Category deleted successfully'
    });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete category',
      message: error.message
    });
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory
};
