const db = require('../knexfile');
const knex = require('knex')(db.development);

// Get all cities
const getCities = async (req, res) => {
  try {
    const cities = await knex('cities')
      .select('*')
      .orderBy('name', 'asc');

    res.json({
      success: true,
      cities
    });
  } catch (error) {
    console.error('Get cities error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch cities',
      message: error.message
    });
  }
};

// Create city
const createCity = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'City name is required'
      });
    }

    const [cityId] = await knex('cities').insert({
      name,
      description: description || null,
      created_at: knex.fn.now(),
      updated_at: knex.fn.now()
    });

    res.json({
      success: true,
      cityId,
      message: 'City created successfully'
    });
  } catch (error) {
    console.error('Create city error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create city',
      message: error.message
    });
  }
};

// Update city
const updateCity = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    await knex('cities')
      .where('id', id)
      .update({
        name,
        description: description || null,
        updated_at: knex.fn.now()
      });

    res.json({
      success: true,
      message: 'City updated successfully'
    });
  } catch (error) {
    console.error('Update city error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update city',
      message: error.message
    });
  }
};

// Delete city
const deleteCity = async (req, res) => {
  try {
    const { id } = req.params;

    await knex('cities').where('id', id).delete();

    res.json({
      success: true,
      message: 'City deleted successfully'
    });
  } catch (error) {
    console.error('Delete city error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete city',
      message: error.message
    });
  }
};

// Get all locations
const getLocations = async (req, res) => {
  try {
    const { city_id } = req.query;

    let query = knex('locations')
      .leftJoin('cities', 'locations.city_id', 'cities.id')
      .select(
        'locations.*',
        'cities.name as city_name'
      );

    if (city_id) {
      query = query.where('locations.city_id', city_id);
    }

    const locations = await query.orderBy('locations.name', 'asc');

    res.json({
      success: true,
      locations
    });
  } catch (error) {
    console.error('Get locations error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch locations',
      message: error.message
    });
  }
};

// Create location
const createLocation = async (req, res) => {
  try {
    const { name, description, city_id, latitude, longitude, radius_km } = req.body;

    if (!name || !city_id) {
      return res.status(400).json({
        success: false,
        error: 'Location name and city are required'
      });
    }

    const [locationId] = await knex('locations').insert({
      name,
      description: description || null,
      city_id,
      latitude: latitude || null,
      longitude: longitude || null,
      radius_km: radius_km || 3,
      created_at: knex.fn.now(),
      updated_at: knex.fn.now()
    });

    res.json({
      success: true,
      locationId,
      message: 'Location created successfully'
    });
  } catch (error) {
    console.error('Create location error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create location',
      message: error.message
    });
  }
};

// Update location
const updateLocation = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, city_id, latitude, longitude, radius_km } = req.body;

    await knex('locations')
      .where('id', id)
      .update({
        name,
        description: description || null,
        city_id,
        latitude: latitude || null,
        longitude: longitude || null,
        radius_km: radius_km || 3,
        updated_at: knex.fn.now()
      });

    res.json({
      success: true,
      message: 'Location updated successfully'
    });
  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update location',
      message: error.message
    });
  }
};

// Delete location
const deleteLocation = async (req, res) => {
  try {
    const { id } = req.params;

    await knex('locations').where('id', id).delete();

    res.json({
      success: true,
      message: 'Location deleted successfully'
    });
  } catch (error) {
    console.error('Delete location error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete location',
      message: error.message
    });
  }
};

module.exports = {
  getCities,
  createCity,
  updateCity,
  deleteCity,
  getLocations,
  createLocation,
  updateLocation,
  deleteLocation
};
