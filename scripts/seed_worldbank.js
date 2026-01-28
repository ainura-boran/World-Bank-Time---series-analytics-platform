require("dotenv").config();
const mongoose = require("mongoose");
const axios = require("axios");
const Measurement = require("../models/Measurement");

const COUNTRY = "KAZ";

const INDICATORS = {
  field1: "SP.POP.GROW",     
  field2: "FP.CPI.TOTL.ZG",  
  field3: "NY.GDP.MKTP.CD"   
};

async function fetchIndicator(code) {
  const url = `https://api.worldbank.org/v2/country/${COUNTRY}/indicator/${code}?format=json&per_page=70`;
  const res = await axios.get(url);
  return res.data[1].filter(r => r.value !== null);
}

async function seedWorldBank() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("MongoDB connected");

  const byYear = {};

  for (const [field, indicator] of Object.entries(INDICATORS)) {
    const rows = await fetchIndicator(indicator);
    rows.forEach(r => {
      if (!byYear[r.date]) byYear[r.date] = {};
      byYear[r.date][field] = r.value;
    });
  }

  const docs = Object.entries(byYear).map(([year, values]) => ({
    timestamp: new Date(`${year}-01-01T00:00:00Z`),
    field1: values.field1 ?? null,
    field2: values.field2 ?? null,
    field3: values.field3 ?? null
  }));

  await Measurement.deleteMany({});
  await Measurement.insertMany(docs);

  console.log(`Inserted ${docs.length} World Bank records`);
  await mongoose.disconnect();
}

seedWorldBank().catch(err => {
  console.error(err);
  process.exit(1);
});