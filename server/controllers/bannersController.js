const db = require('../knexfile');
const knex = require('knex')(db.development);

// Get all banners with filters
const getBanners = async (req, res) => {
  try {
    const { search, city, location_id } = req.query;

    let query = knex('banners')
      .leftJoin('cities', 'banners.city_id', 'cities.id')
      .leftJoin('locations', 'banners.location_id', 'locations.id')
      .select(
        'banners.*',
        'cities.name as city_name',
        'locations.name as location_name'
      );

    // Apply filters
    if (search) {
      query = query.where(function() {
        this.where('banners.title', 'like', `%${search}%`)
          .orWhere('banners.subtitle', 'like', `%${search}%`);
      });
    }

    if (city) {
      query = query.where('banners.city_id', city);
    }

    if (location_id) {
      query = query.where('banners.location_id', location_id);
    }

    const banners = await query.orderBy('banners.sort_order', 'asc');

    res.json({
      success: true,
      banners
    });
  } catch (error) {
    console.error('Get banners error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch banners',
      message: error.message
    });
  }
};

// Create banner
const createBanner = async (req, res) => {
  try {
    const { title, subtitle, image_url, link_url, is_active, sort_order, city_id, location_id } = req.body;

    if (!title || !image_url) {
      return res.status(400).json({
        success: false,
        error: 'Title and image URL are required'
      });
    }

    const [bannerId] = await knex('banners').insert({
      title,
      subtitle: subtitle || null,
      image_url,
      link_url: link_url || null,
      is_active: is_active !== undefined ? is_active : true,
      sort_order: sort_order || 0,
      city_id: city_id || null,
      location_id: location_id || null,
      created_at: knex.fn.now(),
      updated_at: knex.fn.now()
    });

    res.json({
      success: true,
      bannerId,
      message: 'Banner created successfully'
    });
  } catch (error) {
    console.error('Create banner error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create banner',
      message: error.message
    });
  }
};

// Update banner
const updateBanner = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, subtitle, image_url, link_url, is_active, sort_order, city_id, location_id } = req.body;

    await knex('banners')
      .where('id', id)
      .update({
        title,
        subtitle: subtitle || null,
        image_url,
        link_url: link_url || null,
        is_active,
        sort_order: sort_order || 0,
        city_id: city_id || null,
        location_id: location_id || null,
        updated_at: knex.fn.now()
      });

    res.json({
      success: true,
      message: 'Banner updated successfully'
    });
  } catch (error) {
    console.error('Update banner error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update banner',
      message: error.message
    });
  }
};

// Delete banner
const deleteBanner = async (req, res) => {
  try {
    const { id } = req.params;

    await knex('banners').where('id', id).delete();

    res.json({
      success: true,
      message: 'Banner deleted successfully'
    });
  } catch (error) {
    console.error('Delete banner error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete banner',
      message: error.message
    });
  }
};

module.exports = {
  getBanners,
  createBanner,
  updateBanner,
  deleteBanner
};
