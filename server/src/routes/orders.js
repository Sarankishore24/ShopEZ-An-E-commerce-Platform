const express = require('express');
const router = express.Router();
const {
  placeOrder, getMyOrders, getOrder, cancelOrder, returnOrder, generateInvoice, createPaymentOrder,
} = require('../controllers/orderController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.post('/create-payment', createPaymentOrder);
router.post('/', placeOrder);
router.get('/my', getMyOrders);
router.get('/:id', getOrder);
router.put('/:id/cancel', cancelOrder);
router.put('/:id/return', returnOrder);
router.get('/:id/invoice', generateInvoice);

module.exports = router;
