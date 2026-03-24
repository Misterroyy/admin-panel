const db = require('../knexfile');
const knex = require('knex')(db.development);

const getDashboardStats = async (req, res) => {
  try {
    const { area } = req.query;

    // Base query builder
    let usersQuery = knex('users');
    let businessesQuery = knex('businesses');
    let businessesStatsQuery = knex('businesses');
    let productsQuery = knex('business_products');
    let productsStatsQuery = knex('business_products');
    let ordersQuery = knex('orders');
    let ordersStatsQuery = knex('orders');
    let businessCategoriesQuery = knex('business_categories');
    let businessCategoriesStatsQuery = knex('business_categories');

    // Apply area filter if provided
    if (area) {
      businessesQuery = businessesQuery
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .where('area_businesses.area_id', area)
        .distinct('businesses.id');

      businessesStatsQuery = businessesStatsQuery
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .where('area_businesses.area_id', area);

      productsQuery = productsQuery
        .join('businesses', 'business_products.business_id', 'businesses.id')
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .where('area_businesses.area_id', area)
        .distinct('business_products.id');

      productsStatsQuery = productsStatsQuery
        .join('businesses', 'business_products.business_id', 'businesses.id')
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .where('area_businesses.area_id', area);

      ordersQuery = ordersQuery
        .join('businesses', 'orders.business_id', 'businesses.id')
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .where('area_businesses.area_id', area)
        .distinct('orders.id');

      ordersStatsQuery = ordersStatsQuery
        .join('businesses', 'orders.business_id', 'businesses.id')
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .where('area_businesses.area_id', area);

      businessCategoriesQuery = businessCategoriesQuery
        .join('businesses', 'business_categories.business_id', 'businesses.id')
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .where('area_businesses.area_id', area)
        .distinct('business_categories.id');

      businessCategoriesStatsQuery = businessCategoriesStatsQuery
        .join('businesses', 'business_categories.business_id', 'businesses.id')
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .where('area_businesses.area_id', area);
    }

    // Get business stats (without distinct for aggregate functions)
    const businessStats = await businessesStatsQuery
      .select(knex.raw('COUNT(DISTINCT businesses.id) as total'))
      .select(knex.raw("SUM(CASE WHEN businesses.is_active = 1 THEN 1 ELSE 0 END) as active"))
      .first();

    // Get product stats
    const productStats = await productsStatsQuery
      .select(knex.raw('COUNT(DISTINCT business_products.id) as total'))
      .first();

    // Get order stats
    const orderStats = await ordersStatsQuery
      .select(knex.raw('COUNT(DISTINCT orders.id) as total'))
      .select(knex.raw("SUM(CASE WHEN orders.status = 'pending' THEN 1 ELSE 0 END) as pending"))
      .select(knex.raw("SUM(CASE WHEN orders.status = 'processing' THEN 1 ELSE 0 END) as processing"))
      .select(knex.raw("SUM(CASE WHEN orders.status = 'delivered' THEN 1 ELSE 0 END) as delivered"))
      .select(knex.raw('SUM(orders.total_amount) as total_revenue'))
      .first();

    // Get business category stats
    const categoryStats = await businessCategoriesStatsQuery
      .select(knex.raw('COUNT(DISTINCT business_categories.id) as total'))
      .first();

    // Get recent activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    let recentOrdersQuery = knex('orders');

    if (area) {
      recentOrdersQuery = recentOrdersQuery
        .join('businesses', 'orders.business_id', 'businesses.id')
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .where('area_businesses.area_id', area);
    }

    const recentOrders = await recentOrdersQuery
      .where('orders.created_at', '>=', thirtyDaysAgo)
      .count('* as count')
      .first();

    // Get revenue time series (last 30 days)
    let revenueTimeSeriesQuery = knex('orders')
      .select(knex.raw('DATE(orders.created_at) as date'))
      .select(knex.raw('SUM(orders.total_amount) as revenue'));

    if (area) {
      revenueTimeSeriesQuery = revenueTimeSeriesQuery
        .join('businesses', 'orders.business_id', 'businesses.id')
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .where('area_businesses.area_id', area);
    }

    const revenueTimeSeries = await revenueTimeSeriesQuery
      .where('orders.created_at', '>=', thirtyDaysAgo)
      .groupBy(knex.raw('DATE(orders.created_at)'))
      .orderBy('date', 'asc');

    // Get orders time series (last 30 days)
    let ordersTimeSeriesQuery = knex('orders')
      .select(knex.raw('DATE(orders.created_at) as date'))
      .select(knex.raw('COUNT(*) as orders'));

    if (area) {
      ordersTimeSeriesQuery = ordersTimeSeriesQuery
        .join('businesses', 'orders.business_id', 'businesses.id')
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .where('area_businesses.area_id', area);
    }

    const ordersTimeSeries = await ordersTimeSeriesQuery
      .where('orders.created_at', '>=', thirtyDaysAgo)
      .groupBy(knex.raw('DATE(orders.created_at)'))
      .orderBy('date', 'asc');

    // Get top categories by revenue
    let topCategoriesQuery = knex('order_items')
      .join('business_products', 'order_items.product_id', 'business_products.id')
      .join('business_categories', 'business_products.business_category_id', 'business_categories.id')
      .select('business_categories.name')
      .select(knex.raw('SUM(order_items.price * order_items.quantity) as revenue'))
      .select(knex.raw('COUNT(DISTINCT order_items.order_id) as orders_count'));

    if (area) {
      topCategoriesQuery = topCategoriesQuery
        .join('businesses', 'business_products.business_id', 'businesses.id')
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .where('area_businesses.area_id', area);
    }

    const topCategories = await topCategoriesQuery
      .groupBy('business_categories.id', 'business_categories.name')
      .orderBy('revenue', 'desc')
      .limit(5);

    // Get top products by revenue
    let topProductsQuery = knex('order_items')
      .join('business_products', 'order_items.product_id', 'business_products.id')
      .select('business_products.name')
      .select(knex.raw('SUM(order_items.price * order_items.quantity) as revenue'))
      .select(knex.raw('SUM(order_items.quantity) as orders_count'));

    if (area) {
      topProductsQuery = topProductsQuery
        .join('businesses', 'business_products.business_id', 'businesses.id')
        .join('area_businesses', 'businesses.id', 'area_businesses.business_id')
        .where('area_businesses.area_id', area);
    }

    const topProducts = await topProductsQuery
      .groupBy('business_products.id', 'business_products.name')
      .orderBy('revenue', 'desc')
      .limit(5);

    // Calculate metrics
    const avgOrderValue = orderStats.total > 0 ? parseFloat(orderStats.total_revenue) / parseInt(orderStats.total) : 0;

    res.json({
      success: true,
      businesses: {
        total: parseInt(businessStats.total) || 0,
        active: parseInt(businessStats.active) || 0
      },
      products: {
        total: parseInt(productStats.total) || 0
      },
      orders: {
        total: parseInt(orderStats.total) || 0,
        pending: parseInt(orderStats.pending) || 0,
        processing: parseInt(orderStats.processing) || 0,
        delivered: parseInt(orderStats.delivered) || 0
      },
      revenue: {
        total: parseFloat(orderStats.total_revenue) || 0
      },
      categories: {
        total: parseInt(categoryStats.total) || 0
      },
      recentActivity: {
        orders: parseInt(recentOrders.count) || 0
      },
      timeSeries: {
        revenue: revenueTimeSeries,
        orders: ordersTimeSeries
      },
      topPerformers: {
        categories: topCategories,
        products: topProducts
      },
      metrics: {
        avgOrderValue: parseFloat(avgOrderValue.toFixed(2))
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dashboard stats',
      message: error.message
    });
  }
};

module.exports = {
  getDashboardStats
};
