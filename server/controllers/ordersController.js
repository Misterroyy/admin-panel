const db = require('../knexfile');
const knex = require('knex')(db.development);

// Get all orders with pagination and filters
const getOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, status, business, area } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = knex('orders')
      .leftJoin('users as customers', 'orders.user_id', 'customers.id')
      .leftJoin('businesses', 'orders.business_id', 'businesses.id')
      .select(
        'orders.*',
        'customers.name as customer_name',
        'customers.email as customer_email',
        'businesses.name as business_name'
      );

    // Apply filters
    if (search) {
      query = query.where(function() {
        this.where('orders.id', 'like', `%${search}%`)
          .orWhere('customers.name', 'like', `%${search}%`)
          .orWhere('customers.email', 'like', `%${search}%`);
      });
    }

    if (status) {
      query = query.where('orders.status', status);
    }

    if (business) {
      query = query.where('orders.business_id', business);
    }

    // Filter by area through area_businesses
    if (area) {
      query = query
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .where('area_businesses.area_id', area)
        .distinct('orders.id');
    }

    // Get total count
    let countQuery = knex('orders')
      .leftJoin('users as customers', 'orders.user_id', 'customers.id')
      .leftJoin('businesses', 'orders.business_id', 'businesses.id');

    if (search) {
      countQuery = countQuery.where(function() {
        this.where('orders.id', 'like', `%${search}%`)
          .orWhere('customers.name', 'like', `%${search}%`)
          .orWhere('customers.email', 'like', `%${search}%`);
      });
    }

    if (status) {
      countQuery = countQuery.where('orders.status', status);
    }

    if (business) {
      countQuery = countQuery.where('orders.business_id', business);
    }

    if (area) {
      countQuery = countQuery
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .where('area_businesses.area_id', area);
    }

    const countResult = await countQuery.countDistinct('orders.id as total').first();
    const total = countResult?.total || 0;

    // Get paginated results
    const orders = await query
      .limit(parseInt(limit))
      .offset(offset)
      .orderBy('orders.created_at', 'desc');

    // Fetch order items for each order
    const ordersWithItems = await Promise.all(
      orders.map(async (order) => {
        const items = await knex('order_items')
          .leftJoin('business_products', 'order_items.product_id', 'business_products.id')
          .where('order_items.order_id', order.id)
          .select(
            'order_items.id',
            'order_items.quantity',
            'order_items.price',
            'business_products.name as product_name',
            'business_products.description as product_description',
            'business_products.image_url'
          );
        return {
          ...order,
          items
        };
      })
    );

    res.json({
      success: true,
      orders: ordersWithItems,
      pagination: {
        total: parseInt(total),
        pages: Math.ceil(parseInt(total) / parseInt(limit)),
        limit: parseInt(limit),
        page: parseInt(page)
      }
    });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch orders',
      message: error.message
    });
  }
};

// Update order status
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        error: 'Status is required'
      });
    }

    await knex('orders')
      .where('id', id)
      .update({
        status,
        updated_at: knex.fn.now()
      });

    res.json({
      success: true,
      message: 'Order status updated successfully'
    });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update order status',
      message: error.message
    });
  }
};

module.exports = {
  getOrders,
  updateOrderStatus
};
