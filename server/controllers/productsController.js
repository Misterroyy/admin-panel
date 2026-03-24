const db = require('../knexfile');
const knex = require('knex')(db.development);

// Get all products with pagination and filters
const getProducts = async (req, res) => {
  try {
    const { page = 1, limit = 12, search, business_id, business_category_id } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = knex('business_products')
      .leftJoin('businesses', 'business_products.business_id', 'businesses.id')
      .leftJoin('business_categories', 'business_products.business_category_id', 'business_categories.id')
      .select(
        'business_products.*',
        'businesses.name as business_name',
        'business_categories.name as category_name'
      );

    // Apply filters
    if (search) {
      query = query.where(function() {
        this.where('business_products.name', 'like', `%${search}%`)
          .orWhere('business_products.description', 'like', `%${search}%`);
      });
    }

    if (business_id) {
      query = query.where('business_products.business_id', business_id);
    }

    if (business_category_id) {
      query = query.where('business_products.business_category_id', business_category_id);
    }

    // Get total count
    const countResult = await knex('business_products')
      .leftJoin('businesses', 'business_products.business_id', 'businesses.id')
      .leftJoin('business_categories', 'business_products.business_category_id', 'business_categories.id')
      .where(function() {
        if (search) {
          this.where('business_products.name', 'like', `%${search}%`)
            .orWhere('business_products.description', 'like', `%${search}%`);
        }
      })
      .modify(function(qb) {
        if (business_id) qb.where('business_products.business_id', business_id);
        if (business_category_id) qb.where('business_products.business_category_id', business_category_id);
      })
      .count('business_products.id as total')
      .first();

    const total = countResult?.total || 0;

    // Get paginated results
    const products = await query
      .limit(parseInt(limit))
      .offset(offset)
      .orderBy('business_products.created_at', 'desc');

    res.json({
      success: true,
      products,
      pagination: {
        total: parseInt(total),
        pages: Math.ceil(parseInt(total) / parseInt(limit)),
        limit: parseInt(limit),
        page: parseInt(page)
      }
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch products',
      message: error.message
    });
  }
};

// Create product
const createProduct = async (req, res) => {
  try {
    const { name, description, price, business_id, business_category_id, stock_quantity, image_url } = req.body;

    if (!name || !business_id || !business_category_id || !price || stock_quantity === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, business_id, business_category_id, price, stock_quantity'
      });
    }

    const [result] = await knex('business_products').insert({
      name,
      description: description || null,
      price: parseFloat(price),
      business_id: parseInt(business_id),
      business_category_id: parseInt(business_category_id),
      stock_quantity: parseInt(stock_quantity),
      image_url: image_url || null,
      created_at: knex.fn.now(),
      updated_at: knex.fn.now()
    });

    res.json({
      success: true,
      message: 'Product created successfully',
      productId: result
    });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create product',
      message: error.message
    });
  }
};

// Update product
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, business_id, business_category_id, stock_quantity, image_url } = req.body;

    const updateData = {
      updated_at: knex.fn.now()
    };

    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (price !== undefined) updateData.price = parseFloat(price);
    if (business_id !== undefined) updateData.business_id = parseInt(business_id);
    if (business_category_id !== undefined) updateData.business_category_id = parseInt(business_category_id);
    if (stock_quantity !== undefined) updateData.stock_quantity = parseInt(stock_quantity);
    if (image_url !== undefined) updateData.image_url = image_url;

    await knex('business_products').where('id', id).update(updateData);

    res.json({
      success: true,
      message: 'Product updated successfully'
    });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update product',
      message: error.message
    });
  }
};

// Delete product
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    await knex('business_products').where('id', id).delete();

    res.json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete product',
      message: error.message
    });
  }
};

module.exports = {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct
};
