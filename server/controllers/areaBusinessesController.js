const db = require('../knexfile');
const knex = require('knex')(db.development);

// Get all area-businesses with pagination and filtering
const getAreaBusinesses = async (req, res) => {
  try {
    const { page = 1, limit = 100, area_id, business_id, city_id } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = knex('area_businesses')
      .leftJoin('businesses', 'area_businesses.business_id', 'businesses.id')
      .leftJoin('locations', 'area_businesses.area_id', 'locations.id')
      .leftJoin('cities', 'locations.city_id', 'cities.id')
      .select(
        'area_businesses.*',
        'businesses.name',
        'businesses.email',
        'businesses.phone',
        'locations.name as location_name',
        'locations.id as area_id',
        'cities.id as city_id',
        'cities.name as city_name'
      );

    // Apply filters
    if (area_id) {
      query = query.where('area_businesses.area_id', area_id);
    }

    if (business_id) {
      query = query.where('area_businesses.business_id', business_id);
    }

    if (city_id) {
      query = query.where('cities.id', city_id);
    }

    // Get total count
    const countQuery = query.clone().clearSelect().count('area_businesses.id as count').first();
    const { count } = await countQuery;

    // Get paginated results
    const area_businesses = await query
      .limit(parseInt(limit))
      .offset(offset)
      .orderBy('area_businesses.created_at', 'desc');

    const totalPages = Math.ceil(parseInt(count) / parseInt(limit));

    res.json({
      success: true,
      area_businesses,
      pagination: {
        total: parseInt(count),
        limit: parseInt(limit),
        offset: offset,
        page: parseInt(page),
        pages: totalPages
      }
    });
  } catch (error) {
    console.error('Get area-businesses error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch area-businesses',
      message: error.message
    });
  }
};

// Create area-business relationship
const createAreaBusiness = async (req, res) => {
  try {
    const { area_id, business_id } = req.body;

    if (!area_id || !business_id) {
      return res.status(400).json({
        success: false,
        error: 'Area ID and Business ID are required'
      });
    }

    // Check if relationship already exists
    const existing = await knex('area_businesses')
      .where('area_id', area_id)
      .where('business_id', business_id)
      .first();

    if (existing) {
      return res.status(400).json({
        success: false,
        error: 'This area-business relationship already exists'
      });
    }

    const [id] = await knex('area_businesses').insert({
      area_id,
      business_id,
      created_at: knex.fn.now(),
      updated_at: knex.fn.now()
    });

    res.json({
      success: true,
      id,
      message: 'Area-business relationship created successfully'
    });
  } catch (error) {
    console.error('Create area-business error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create area-business relationship',
      message: error.message
    });
  }
};

// Delete area-business relationship
const deleteAreaBusiness = async (req, res) => {
  try {
    const { id } = req.params;

    await knex('area_businesses').where('id', id).delete();

    res.json({
      success: true,
      message: 'Area-business relationship deleted successfully'
    });
  } catch (error) {
    console.error('Delete area-business error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete area-business relationship',
      message: error.message
    });
  }
};

module.exports = {
  getAreaBusinesses,
  createAreaBusiness,
  deleteAreaBusiness
};
