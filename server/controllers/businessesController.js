const db = require('../knexfile');
const knex = require('knex')(db.development);

// Get all businesses with pagination and filters
const getBusinesses = async (req, res) => {
  try {
    const { limit = 10, offset = 0, search, area, city } = req.query;

    let query = knex('businesses')
      .leftJoin('categories', 'businesses.category_id', 'categories.id')
      .select(
        'businesses.*',
        'categories.name as category_name',
        'categories.description as category_description'
      );

    // Apply filters
    if (search) {
      query = query.where(function() {
        this.where('businesses.name', 'like', `%${search}%`)
          .orWhere('businesses.email', 'like', `%${search}%`)
          .orWhere('businesses.phone', 'like', `%${search}%`);
      });
    }

    if (area) {
      // Join with area_businesses to filter by area
      query = query
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .where('area_businesses.area_id', area)
        .distinct('businesses.id');
    }

    if (city) {
      // Filter by city through area_businesses and locations
      query = query
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .join('locations', 'area_businesses.area_id', 'locations.id')
        .where('locations.city_id', city)
        .distinct('businesses.id');
    }

    // Get total count
    const countQuery = query.clone().clearSelect().countDistinct('businesses.id as count').first();
    const { count } = await countQuery;

    // Get paginated results
    const businesses = await query
      .limit(parseInt(limit))
      .offset(parseInt(offset))
      .orderBy('businesses.created_at', 'desc');

    // Get area_ids for each business
    for (let business of businesses) {
      const areas = await knex('area_businesses')
        .where('business_id', business.id)
        .select('area_id');
      business.area_ids = areas.map(a => a.area_id).join(',');
    }

    res.json({
      success: true,
      businesses,
      pagination: {
        total: parseInt(count),
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });
  } catch (error) {
    console.error('Get businesses error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch businesses',
      message: error.message
    });
  }
};

// Update business
const updateBusiness = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, description, address, latitude, longitude, category_id, is_active, is_verified } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        error: 'Business ID is required'
      });
    }

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        error: 'Business name and email are required'
      });
    }

    // Check if email already exists for another business
    const existingBusiness = await knex('businesses')
      .where('email', email)
      .where('id', '!=', id)
      .first();

    if (existingBusiness) {
      return res.status(400).json({
        success: false,
        error: 'Email already exists for another business'
      });
    }

    const updateData = {
      name,
      email,
      phone: phone || null,
      description: description || null,
      address: address || null,
      latitude: latitude || null,
      longitude: longitude || null,
      category_id: category_id || null,
      is_active: is_active !== undefined ? is_active : true,
      is_verified: is_verified !== undefined ? is_verified : false,
      updated_at: knex.fn.now()
    };

    await knex('businesses').where('id', id).update(updateData);

    res.json({
      success: true,
      message: 'Business updated successfully'
    });
    
  } catch (error) {
    console.error('Update business error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update business',
      message: error.message
    });
  }
};

// Delete business
const deleteBusiness = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        error: 'Business ID is required'
      });
    }

    // Delete associated area_businesses records first
    await knex('area_businesses').where('business_id', id).delete();

    // Delete the business
    await knex('businesses').where('id', id).delete();

    res.json({
      success: true,
      message: 'Business deleted successfully'
    });
  } catch (error) {
    console.error('Delete business error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete business',
      message: error.message
    });
  }
};

module.exports = {
  getBusinesses,
  updateBusiness,
  deleteBusiness
};
