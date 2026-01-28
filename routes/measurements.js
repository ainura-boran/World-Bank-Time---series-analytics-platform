const express = require("express");
const Measurement = require("../models/Measurement");

const router = express.Router();

const ALLOWED_FIELDS = new Set(["field1", "field2", "field3"]);

function parseISODateOnly(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(s + "T00:00:00.000Z");
  return Number.isNaN(d.getTime()) ? null : d;
}

function httpError(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}

router.get("/", async (req, res, next) => {
  try {
    const { field, start_date, end_date } = req.query;
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || "500", 10), 1), 2000);

    if (!ALLOWED_FIELDS.has(field)) {
      throw httpError(400, `Invalid field. Use one of: ${[...ALLOWED_FIELDS].join(", ")}`);
    }

    const start = start_date ? parseISODateOnly(start_date) : null;
    const end = end_date ? parseISODateOnly(end_date) : null;

    if ((start_date && !start) || (end_date && !end)) {
      throw httpError(400, "Invalid date format. Use YYYY-MM-DD.");
    }
    if (start && end && start > end) {
      throw httpError(400, "start_date must be <= end_date");
    }

    const query = {};
    if (start || end) query.timestamp = {};
    if (start) query.timestamp.$gte = start;
    if (end) {
      const endInclusive = new Date(end.getTime() + 24 * 60 * 60 * 1000 - 1);
      query.timestamp.$lte = endInclusive;
    }

    const projection = { timestamp: 1, [field]: 1, _id: 0 };

    const cursor = Measurement.find(query, projection).sort({ timestamp: 1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const [items, total] = await Promise.all([
      cursor.exec(),
      Measurement.countDocuments(query)
    ]);

    if (items.length === 0) {
      throw httpError(404, "No data found in the specified range.");
    }

    res.json({
      page,
      limit,
      total,
      data: items
    });
  } catch (err) {
    next(err);
  }
});

router.get("/metrics", async (req, res, next) => {
  try {
    const { field, start_date, end_date } = req.query;

    if (!ALLOWED_FIELDS.has(field)) {
      throw httpError(400, `Invalid field. Use one of: ${[...ALLOWED_FIELDS].join(", ")}`);
    }

    const start = start_date ? parseISODateOnly(start_date) : null;
    const end = end_date ? parseISODateOnly(end_date) : null;

    if ((start_date && !start) || (end_date && !end)) {
      throw httpError(400, "Invalid date format. Use YYYY-MM-DD.");
    }
    if (start && end && start > end) {
      throw httpError(400, "start_date must be <= end_date");
    }

    const match = {};
    if (start || end) match.timestamp = {};
    if (start) match.timestamp.$gte = start;
    if (end) {
      const endInclusive = new Date(end.getTime() + 24 * 60 * 60 * 1000 - 1);
      match.timestamp.$lte = endInclusive;
    }

    match[field] = { $type: "number" };

    const pipeline = [
      { $match: match },
      {
        $group: {
          _id: null,
          avg: { $avg: `$${field}` },
          min: { $min: `$${field}` },
          max: { $max: `$${field}` },
          stdDev: { $stdDevPop: `$${field}` },
          count: { $sum: 1 }
        }
      },
      { $project: { _id: 0 } }
    ];

    const result = await Measurement.aggregate(pipeline);
    if (!result.length) {
      throw httpError(404, "No data found for metrics in the specified range.");
    }

    const m = result[0];
    res.json({
      ...m,
      avg: Number(m.avg.toFixed(4)),
      stdDev: Number(m.stdDev.toFixed(4))
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;