require("dotenv").config();
const mongoose = require("mongoose");
const Measurement = require("../models/Measurement");

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);

  await Measurement.deleteMany({});

  const start = new Date("2025-01-01T00:00:00.000Z");
  const docs = [];

  for (let i = 0; i < 24 * 14; i++) { 
    const ts = new Date(start.getTime() + i * 60 * 60 * 1000);
    docs.push({
      timestamp: ts,
      field1: Number(rand(18, 28).toFixed(2)),
      field2: Number(rand(30, 70).toFixed(2)),
      field3: Number(rand(400, 900).toFixed(2))
    });
  }

  await Measurement.insertMany(docs);
  console.log("Seed done:", docs.length, "documents");
  await mongoose.disconnect();
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});