require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");

const measurementsRouter = require("./routes/measurements");

const app = express();
app.use(express.json());

app.use(express.static(path.join(__dirname, "public")));

app.use("/api/measurements", measurementsRouter);

app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || "Internal Server Error"
  });
});

async function start() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("MongoDB connected");
  app.listen(process.env.PORT || 3000, () => {
    console.log(`Server running on http://localhost:${process.env.PORT || 3000}`);
  });
}

start().catch((e) => {
  console.error(e);
  process.exit(1);
});