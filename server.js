if (process.env.NODE_ENV !== "production") {
  require("dotenv").config();
}
const express = require("express");
const cors = require("cors");
const app = express();
const path = require("path");
const fs = require("fs");
const ExpressError = require("./utils/expressError");
const apiRoutes = require("./routes/api");

const port = process.env.PORT || 3000;
const clientDist = path.join(__dirname, "client", "dist");

app.use(cors({ origin: true, credentials: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/api/webhooks/razorpay", express.raw({ type: "application/json" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", apiRoutes);

if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      return next();
    }
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.get("/health", (req, res) => {
  res.json({ ok: true, service: "FastBed eCommerce API" });
});

app.all("*", (req, res, next) => {
  next(new ExpressError("Route not found", 404));
});

app.use((err, req, res, next) => {
  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    error: err.message || "Oh no, something went wrong",
  });
});

app.listen(port, () => {
  console.log(`FastBed eCommerce API running on port ${port}`);
});