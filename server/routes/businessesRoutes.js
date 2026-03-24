const express = require('express');
const router = express.Router();
const { getBusinesses, updateBusiness, deleteBusiness } = require('../controllers/businessesController');

router.get('/', getBusinesses);
router.put('/:id', updateBusiness);
router.delete('/:id', deleteBusiness);

module.exports = router;
