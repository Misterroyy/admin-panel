const express = require('express');
const router = express.Router();
const {
  getCities,
  createCity,
  updateCity,
  deleteCity,
  getLocations,
  createLocation,
  updateLocation,
  deleteLocation
} = require('../controllers/locationsController');

// Cities routes
router.get('/cities', getCities);
router.post('/cities', createCity);
router.put('/cities/:id', updateCity);
router.delete('/cities/:id', deleteCity);

// Locations routes
router.get('/locations', getLocations);
router.post('/locations', createLocation);
router.put('/locations/:id', updateLocation);
router.delete('/locations/:id', deleteLocation);

module.exports = router;
