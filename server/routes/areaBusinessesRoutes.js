const express = require('express');
const router = express.Router();
const {
  getAreaBusinesses,
  createAreaBusiness,
  deleteAreaBusiness
} = require('../controllers/areaBusinessesController');

// Area-businesses routes
router.get('/', getAreaBusinesses);
router.post('/', createAreaBusiness);
router.delete('/:id', deleteAreaBusiness);

module.exports = router;
