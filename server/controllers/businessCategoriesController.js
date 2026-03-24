const db = require('../db');

// Get all business categories with pagination and filters
const getBusinessCategories = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 12, 
      search = '', 
      business_id,
      status,
      area_id,
      city_id,
      location_id 
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = `
      SELECT 
        bc.*,
        b.name as business_name,
        b.email as business_email,
        COUNT(bp.id) as product_count
      FROM business_categories bc
      LEFT JOIN businesses b ON bc.business_id = b.id
      LEFT JOIN business_products bp ON bc.id = bp.business_category_id
      WHERE 1=1
    `;

    const params = [];

    // Filter by area_id through area_businesses table
    if (area_id) {
      query += `
        AND bc.business_id IN (
          SELECT DISTINCT business_id FROM area_businesses WHERE area_id = ?
        )
      `;
      params.push(area_id);
    }

    if (search) {
      query += ` AND (bc.name LIKE ? OR bc.description LIKE ? OR b.name LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (business_id) {
      query += ` AND bc.business_id = ?`;
      params.push(business_id);
    }

    if (status) {
      const isActive = status === 'active' ? 1 : 0;
      query += ` AND bc.is_active = ?`;
      params.push(isActive);
    }

    if (location_id) {
      query += ` AND bc.location_id = ?`;
      params.push(location_id);
    }

    if (city_id) {
      query += ` AND b.city_id = ?`;
      params.push(city_id);
    }

    // Get total count BEFORE adding GROUP BY and ORDER BY
    const countQueryBase = `
      SELECT COUNT(DISTINCT bc.id) as total
      FROM business_categories bc
      LEFT JOIN businesses b ON bc.business_id = b.id
      WHERE 1=1
    `;
    
    let countQuery = countQueryBase;
    const countParams = [];

    // Filter by area_id through area_businesses table
    if (area_id) {
      countQuery += `
        AND bc.business_id IN (
          SELECT DISTINCT business_id FROM area_businesses WHERE area_id = ?
        )
      `;
      countParams.push(area_id);
    }

    if (search) {
      countQuery += ` AND (bc.name LIKE ? OR bc.description LIKE ? OR b.name LIKE ?)`;
      countParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (business_id) {
      countQuery += ` AND bc.business_id = ?`;
      countParams.push(business_id);
    }

    if (status) {
      const isActive = status === 'active' ? 1 : 0;
      countQuery += ` AND bc.is_active = ?`;
      countParams.push(isActive);
    }

    if (location_id) {
      countQuery += ` AND bc.location_id = ?`;
      countParams.push(location_id);
    }

    if (city_id) {
      countQuery += ` AND b.city_id = ?`;
      countParams.push(city_id);
    }

    const [countResult] = await db.query(countQuery, countParams);
    const total = countResult && countResult[0] ? countResult[0].total : 0;
    console.log('Count query result:', countResult, 'Total:', total);

    query += ` GROUP BY bc.id ORDER BY bc.created_at DESC`;

    // Add pagination
    query += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);

    const [categories] = await db.query(query, params);

    const response = {
      success: true,
      categories,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(total) || 0,
        pages: Math.ceil((parseInt(total) || 0) / parseInt(limit))
      }
    };

    console.log('Business categories response:', {
      categoriesCount: categories.length,
      total: response.pagination.total,
      pages: response.pagination.pages
    });

    res.json(response);
  } catch (error) {
    console.error('Error fetching business categories:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch business categories',
      message: error.message
    });
  }
};

// Create business category
const createBusinessCategory = async (req, res) => {
  try {
    const { business_id, name, description, icon, color } = req.body;

    if (!business_id || !name) {
      return res.status(400).json({
        success: false,
        error: 'Business ID and name are required'
      });
    }

    const [result] = await db.query(
      `INSERT INTO business_categories (business_id, name, description, icon, color, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, NOW(), NOW())`,
      [business_id, name, description || null, icon || null, color || '#3B82F6']
    );

    res.json({
      success: true,
      message: 'Business category created successfully',
      categoryId: result.insertId
    });
  } catch (error) {
    console.error('Error creating business category:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create business category',
      message: error.message
    });
  }
};

// Update business category
const updateBusinessCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, icon, color, is_active } = req.body;

    const updates = [];
    const params = [];

    if (name !== undefined) {
      updates.push('name = ?');
      params.push(name);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      params.push(description);
    }
    if (icon !== undefined) {
      updates.push('icon = ?');
      params.push(icon);
    }
    if (color !== undefined) {
      updates.push('color = ?');
      params.push(color);
    }
    if (is_active !== undefined) {
      updates.push('is_active = ?');
      params.push(is_active ? 1 : 0);
    }

    updates.push('updated_at = NOW()');
    params.push(id);

    await db.query(
      `UPDATE business_categories SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    res.json({
      success: true,
      message: 'Business category updated successfully'
    });
  } catch (error) {
    console.error('Error updating business category:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update business category',
      message: error.message
    });
  }
};

// Delete business category
const deleteBusinessCategory = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        error: 'Category ID is required'
      });
    }

    // Check if category has products
    const [products] = await db.query(
      'SELECT COUNT(*) as count FROM business_products WHERE business_category_id = ?',
      [id]
    );

    if (products && products[0] && products[0].count > 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete category with products',
        message: 'This category has products associated with it. Please remove or reassign the products first.'
      });
    }

    const [result] = await db.query('DELETE FROM business_categories WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        error: 'Business category not found'
      });
    }

    res.json({
      success: true,
      message: 'Business category deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting business category:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete business category',
      message: error.message
    });
  }
};

module.exports = {
  getBusinessCategories,
  createBusinessCategory,
  updateBusinessCategory,
  deleteBusinessCategory
};
