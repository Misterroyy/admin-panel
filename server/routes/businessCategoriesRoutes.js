const express = require('express');
const router = express.Router();
const {
  getBusinessCategories,
  createBusinessCategory,
  updateBusinessCategory,
  deleteBusinessCategory
} = require('../controllers/businessCategoriesController');

// Get all business categories
router.get('/', getBusinessCategories);

// Create business category
router.post('/', createBusinessCategory);

// Update business category
router.put('/:id', updateBusinessCategory);

// Delete business category
router.delete('/:id', deleteBusinessCategory);

module.exports = router;
