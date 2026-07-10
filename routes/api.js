const express = require("express");
const jwt = require("jsonwebtoken");
const store = require("../data/store");
const {
  requireAuth,
  requireRole,
  validateProduct,
  validateOrder,
} = require("../middleware");
const ExpressError = require("../utils/expressError");

const router = express.Router();
const jwtSecret = process.env.JWT_SECRET || "fastbed-demo-secret";

function signUser(user) {
  return jwt.sign(
    {
      sub: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    jwtSecret,
    { expiresIn: "7d" },
  );
}

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

router.get("/health", (req, res) => {
  res.json({ ok: true, message: "FastBed eCommerce API is ready" });
});

router.post("/auth/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      throw new ExpressError("Name, email, and password are required", 400);
    }
    const user = await store.createUser({
      name,
      email,
      password,
      role: "user",
    });
    const token = signUser(user);
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
});

router.post("/auth/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await store.authenticateUser(email, password);
    if (!user) {
      throw new ExpressError("Invalid email or password", 401);
    }
    const token = signUser(user);
    res.json({ token, user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
});

router.get("/auth/me", requireAuth, async (req, res, next) => {
  try {
    const user = await store.findUserById(req.authUser.sub);
    if (!user) {
      throw new ExpressError("User not found", 404);
    }
    res.json({ user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
});

router.get("/products", async (req, res, next) => {
  try {
    const products = await store.listProducts();
    const { category, q, featured } = req.query;
    let filtered = products;
    if (category) {
      filtered = filtered.filter(
        (product) => product.category.toLowerCase() === category.toLowerCase(),
      );
    }
    if (q) {
      const query = q.toLowerCase();
      filtered = filtered.filter((product) =>
        [product.name, product.description, product.brand]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query)),
      );
    }
    if (featured === "true") {
      filtered = filtered.filter((product) => product.featured);
    }
    res.json({ products: filtered });
  } catch (error) {
    next(error);
  }
});

router.get("/products/:id", async (req, res, next) => {
  try {
    const product = await store.findProductById(req.params.id);
    if (!product) {
      throw new ExpressError("Product not found", 404);
    }
    res.json({ product });
  } catch (error) {
    next(error);
  }
});

router.post(
  "/admin/products",
  requireAuth,
  requireRole("admin"),
  validateProduct,
  async (req, res, next) => {
    try {
      const product = await store.createProduct(req.body);
      res.status(201).json({ product });
    } catch (error) {
      next(error);
    }
  },
);

router.put(
  "/admin/products/:id",
  requireAuth,
  requireRole("admin"),
  validateProduct,
  async (req, res, next) => {
    try {
      const product = await store.updateProduct(req.params.id, req.body);
      if (!product) {
        throw new ExpressError("Product not found", 404);
      }
      res.json({ product });
    } catch (error) {
      next(error);
    }
  },
);

router.delete(
  "/admin/products/:id",
  requireAuth,
  requireRole("admin"),
  async (req, res, next) => {
    try {
      const deleted = await store.deleteProduct(req.params.id);
      if (!deleted) {
        throw new ExpressError("Product not found", 404);
      }
      res.json({ deleted: true });
    } catch (error) {
      next(error);
    }
  },
);

router.get("/orders/my", requireAuth, async (req, res, next) => {
  try {
    const orders = await store.listOrdersByUserId(req.authUser.sub);
    res.json({ orders });
  } catch (error) {
    next(error);
  }
});

router.get(
  "/admin/orders",
  requireAuth,
  requireRole("admin"),
  async (req, res, next) => {
    try {
      const orders = await store.listOrders();
      res.json({ orders });
    } catch (error) {
      next(error);
    }
  },
);

router.put(
  "/admin/orders/:id/status",
  requireAuth,
  requireRole("admin"),
  async (req, res, next) => {
    try {
      const { orderStatus, paymentStatus } = req.body;
      const order = await store.updateOrder(req.params.id, {
        orderStatus,
        paymentStatus,
      });
      if (!order) {
        throw new ExpressError("Order not found", 404);
      }
      res.json({ order });
    } catch (error) {
      next(error);
    }
  },
);

router.post("/orders", requireAuth, validateOrder, async (req, res, next) => {
  try {
    const products = await store.listProducts();
    const lookup = new Map(products.map((product) => [product._id, product]));

    const items = req.body.items.map((item) => {
      const product = lookup.get(item.productId);
      if (!product) {
        throw new ExpressError(`Product ${item.productId} not found`, 404);
      }
      const quantity = Number(item.quantity || 1);
      return {
        productId: product._id,
        name: product.name,
        price: product.price,
        quantity,
        image: product.image,
        lineTotal: Number((product.price * quantity).toFixed(2)),
      };
    });

    const subtotal = Number(
      items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2),
    );
    const shippingCost = subtotal > 100 ? 0 : 9.99;
    const tax = Number((subtotal * 0.18).toFixed(2));
    const total = Number((subtotal + shippingCost + tax).toFixed(2));

    const order = await store.createOrder({
      userId: req.authUser.sub,
      email: req.authUser.email,
      items,
      shippingAddress: req.body.shippingAddress,
      paymentMethod: req.body.paymentMethod,
      paymentStatus:
        req.body.paymentMethod === "cod" ? "pending" : "requires_action",
      orderStatus: "processing",
      subtotal,
      shippingCost,
      tax,
      total,
    });

    res.status(201).json({ order });
  } catch (error) {
    next(error);
  }
});

router.post("/webhooks/razorpay", (req, res, next) => {
  try {
    const signature = req.headers["x-razorpay-signature"];
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || "";
    if (!secret) {
      return res
        .status(200)
        .json({
          received: true,
          verified: false,
          note: "Webhook secret not configured",
        });
    }

    if (!signature) {
      throw new ExpressError("Missing Razorpay signature", 400);
    }

    const crypto = require("crypto");
    const digest = crypto
      .createHmac("sha256", secret)
      .update(req.body)
      .digest("hex");
    if (digest !== signature) {
      throw new ExpressError("Invalid webhook signature", 400);
    }

    res.json({ received: true, verified: true });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
