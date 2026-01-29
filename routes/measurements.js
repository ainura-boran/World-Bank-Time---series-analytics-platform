const express = require("express");
const c = require("../controllers/measurementsController");

const router = express.Router();

router.get("/", c.getMeasurements);
router.get("/metrics", c.getMetrics);

module.exports = router;