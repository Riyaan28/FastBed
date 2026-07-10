const Joi = require("joi");
const ExpressError = require("./utils/expressError");
const store = require("./data/store");
const jwt = require("jsonwebtoken");

const hospitalSchema = Joi.object()
  .keys({
    name: Joi.string().required(),
    address: Joi.string().required(),
    email: Joi.string().email().required(),
    phoneNo: Joi.number().required(),
    about: Joi.string().required(),
    beds: Joi.number().required(),
  })
  .required();

module.exports.isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    req.flash("error", "You need to login first");
    return res.redirect("/home");
  }
  next();
};

module.exports.isSignedIn = (req, res, next) => {
  if (req.isAuthenticated()) {
    console.log(req.isAuthenticated());
    req.flash("error", "need to logout first");
    return res.redirect("/home");
  }
  next();
};
module.exports.validateHospital = (req, res, next) => {
  const { name, address, phoneNo, about, email, beds } = req.body;
  const { error } = hospitalSchema.validate({
    name,
    address,
    phoneNo,
    about,
    email,
    beds,
  });
  if (error) {
    return next(new ExpressError(error.message, 400));
  }
  next();
};

module.exports.isAuthor = async (req, res, next) => {
  const { id } = req.params;
  const hospital = await store.findHospitalById(id);
  if (!hospital) {
    throw new ExpressError("Hospital not found", 404);
  }
  if (req.user && req.user.username === hospital.username) {
    return next();
  }
  req.flash("error", "You are not the author");
  res.redirect("/home");
};

const productSchema = Joi.object({
  name: Joi.string().required(),
  description: Joi.string().required(),
  price: Joi.number().positive().required(),
  category: Joi.string().required(),
  image: Joi.string().uri().allow("", null),
  stock: Joi.number().integer().min(0).required(),
  featured: Joi.boolean().optional(),
  brand: Joi.string().allow("", null),
}).required();

const orderSchema = Joi.object({
  items: Joi.array().min(1).required(),
  shippingAddress: Joi.object({
    fullName: Joi.string().required(),
    phone: Joi.string().required(),
    address: Joi.string().required(),
    city: Joi.string().required(),
    postalCode: Joi.string().required(),
    country: Joi.string().required(),
  }).required(),
  paymentMethod: Joi.string().required(),
}).required();

module.exports.requireAuth = (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return next(new ExpressError("Authentication required", 401));
  }

  try {
    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET || "fastbed-demo-secret",
    );
    req.authUser = payload;
    next();
  } catch (error) {
    next(new ExpressError("Invalid or expired token", 401));
  }
};

module.exports.requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.authUser || !roles.includes(req.authUser.role)) {
      return next(new ExpressError("Forbidden", 403));
    }
    next();
  };

module.exports.validateProduct = (req, res, next) => {
  const { error } = productSchema.validate(req.body);
  if (error) {
    return next(new ExpressError(error.message, 400));
  }
  next();
};

module.exports.validateOrder = (req, res, next) => {
  const { error } = orderSchema.validate(req.body);
  if (error) {
    return next(new ExpressError(error.message, 400));
  }
  next();
};
