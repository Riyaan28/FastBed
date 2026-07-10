import React, { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  addItem,
  clearCart,
  createOrder,
  createProduct,
  fetchAllProducts,
  fetchProducts,
  hydrateSession,
  loginUser,
  logout,
  registerUser,
  removeItem,
  updateQuantity,
} from "./store";
import { api } from "./api";

const categories = ["All", "Wearables", "Audio", "Accessories", "Lifestyle"];

const projectHighlights = [
  {
    title: "Secure storefront",
    copy: "JWT login, role-based access, and protected checkout flows for buyers and admins.",
    metric: "Auth + RBAC",
  },
  {
    title: "Inventory engine",
    copy: "Product cards, stock counts, and admin CRUD built for fast catalog updates.",
    metric: "Redux + API",
  },
  {
    title: "Payment-ready checkout",
    copy: "Order placement and Razorpay webhook verification are wired for real payments.",
    metric: "Orders + webhooks",
  },
];

function money(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
}

function Shell({ children }) {
  const dispatch = useDispatch();
  const authUser = useSelector((state) => state.auth.user);
  const cartItems = useSelector((state) => state.cart.items);

  useEffect(() => {
    dispatch(hydrateSession());
    dispatch(fetchProducts());
  }, [dispatch]);

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/">
          <span className="brand-mark">FB</span>
          <span>
            FastBed <small>eCommerce Platform</small>
          </span>
        </Link>

        <nav className="nav-links">
          <NavLink to="/products">Products</NavLink>
          <NavLink to="/cart">Cart ({cartCount})</NavLink>
          <NavLink to="/auth">{authUser ? authUser.name : "Login"}</NavLink>
          {authUser?.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
        </nav>
      </header>

      {children}
    </div>
  );
}

function Hero() {
  const products = useSelector((state) => state.products.items);
  const featured = useMemo(
    () => products.filter((product) => product.featured),
    [products],
  );
  return (
    <>
      <section className="hero panel">
        <div>
          <p className="eyebrow">React.js + Node.js + Express.js + Redux</p>
          <h1>FastBed eCommerce Platform</h1>
          <p className="lead">
            A clean storefront starter for product discovery, inventory control,
            order placement, and admin operations.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-dark" to="/products">
              Browse products
            </Link>
            <Link className="btn btn-ghost" to="/cart">
              Open cart
            </Link>
          </div>
          <div className="stats">
            <div>
              <strong>1,000+</strong>
              <span>products</span>
            </div>
            <div>
              <strong>500+</strong>
              <span>users</span>
            </div>
            <div>
              <strong>Mongo</strong>
              <span>ready stack</span>
            </div>
          </div>
        </div>
        <div className="hero-card">
          <div className="hero-gradient" />
          <div className="hero-card-inner">
            <h3>Featured catalog</h3>
            <p>
              Inventory-aware, responsive, and ready for auth, orders, and
              payments.
            </p>
            <div className="mini-grid">
              {featured.slice(0, 4).map((product) => (
                <article key={product._id} className="mini-card">
                  <img src={product.image} alt={product.name} />
                  <span>{product.name}</span>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="project-strip">
        {projectHighlights.map((project) => (
          <article key={project.title} className="project-card panel">
            <span className="project-badge">{project.metric}</span>
            <h3>{project.title}</h3>
            <p>{project.copy}</p>
          </article>
        ))}
      </section>

      <section className="section-head">
        <div>
          <p className="eyebrow">Built for growth</p>
          <h2>Inventory, orders, and secure checkout flows</h2>
        </div>
        <p>
          JWT auth, role-based admin actions, Redux state, and a Razorpay
          webhook endpoint are already wired into the backend.
        </p>
      </section>
    </>
  );
}

function ProductsPage() {
  const dispatch = useDispatch();
  const products = useSelector((state) => state.products.items);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  const visibleProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        category === "All" || product.category === category;
      const matchesQuery = [product.name, product.description, product.brand]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query.toLowerCase()));
      return matchesCategory && matchesQuery;
    });
  }, [category, products, query]);

  useEffect(() => {
    dispatch(fetchAllProducts(""));
  }, [dispatch]);

  return (
    <section className="page-stack">
      <div className="section-head compact">
        <div>
          <p className="eyebrow">Catalog</p>
          <h2>Products built for discovery and conversion</h2>
        </div>
        <div className="search-bar">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search products"
          />
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="product-grid">
        {visibleProducts.map((product) => (
          <ProductCard key={product._id} product={product} />
        ))}
      </div>
    </section>
  );
}

function ProductCard({ product }) {
  const dispatch = useDispatch();
  return (
    <article className="product-card panel">
      <img src={product.image} alt={product.name} />
      <div className="product-card-body">
        <div className="product-meta">
          <span>{product.category}</span>
          <span>{product.stock} in stock</span>
        </div>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <div className="product-footer">
          <strong>{money(product.price)}</strong>
          <button
            className="btn btn-dark"
            onClick={() =>
              dispatch(
                addItem({
                  productId: product._id,
                  name: product.name,
                  price: product.price,
                  image: product.image,
                  quantity: 1,
                }),
              )
            }
          >
            Add to cart
          </button>
        </div>
      </div>
    </article>
  );
}

function CartPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const authUser = useSelector((state) => state.auth.user);
  const items = useSelector((state) => state.cart.items);
  const [shippingAddress, setShippingAddress] = useState({
    fullName: "",
    phone: "",
    address: "",
    city: "",
    postalCode: "",
    country: "",
  });
  const [paymentMethod, setPaymentMethod] = useState("razorpay");
  const [message, setMessage] = useState("");

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const shippingCost = subtotal > 100 ? 0 : 9.99;
  const tax = subtotal * 0.18;
  const total = subtotal + shippingCost + tax;

  async function placeOrder() {
    if (!authUser) {
      navigate("/auth");
      return;
    }
    const payload = {
      items: items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      })),
      shippingAddress,
      paymentMethod,
    };
    const result = await dispatch(createOrder(payload));
    if (result.meta.requestStatus === "fulfilled") {
      setMessage("Order placed successfully.");
      dispatch(clearCart());
    } else {
      setMessage(result.payload || "Order failed.");
    }
  }

  return (
    <section className="page-stack">
      <div className="section-head compact">
        <div>
          <p className="eyebrow">Checkout</p>
          <h2>Secure shopping and order processing</h2>
        </div>
      </div>

      <div className="checkout-grid">
        <div className="panel checkout-panel">
          <h3>Cart items</h3>
          {items.length === 0 ? (
            <p>Your cart is empty.</p>
          ) : (
            items.map((item) => (
              <div className="cart-row" key={item.productId}>
                <img src={item.image} alt={item.name} />
                <div>
                  <strong>{item.name}</strong>
                  <p>
                    {money(item.price)} x {item.quantity}
                  </p>
                </div>
                <div className="cart-row-actions">
                  <button
                    className="icon-btn"
                    onClick={() =>
                      dispatch(
                        updateQuantity({
                          productId: item.productId,
                          quantity: Math.max(1, item.quantity - 1),
                        }),
                      )
                    }
                  >
                    -
                  </button>
                  <button
                    className="icon-btn"
                    onClick={() =>
                      dispatch(
                        updateQuantity({
                          productId: item.productId,
                          quantity: item.quantity + 1,
                        }),
                      )
                    }
                  >
                    +
                  </button>
                  <button
                    className="text-btn"
                    onClick={() => dispatch(removeItem(item.productId))}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="panel checkout-panel">
          <h3>Shipping details</h3>
          {Object.keys(shippingAddress).map((key) => (
            <input
              key={key}
              value={shippingAddress[key]}
              onChange={(event) =>
                setShippingAddress((current) => ({
                  ...current,
                  [key]: event.target.value,
                }))
              }
              placeholder={key}
            />
          ))}
          <select
            value={paymentMethod}
            onChange={(event) => setPaymentMethod(event.target.value)}
          >
            <option value="razorpay">Razorpay</option>
            <option value="cod">Cash on delivery</option>
          </select>

          <div className="totals">
            <span>Subtotal</span>
            <strong>{money(subtotal)}</strong>
            <span>Shipping</span>
            <strong>{money(shippingCost)}</strong>
            <span>Tax</span>
            <strong>{money(tax)}</strong>
            <span>Total</span>
            <strong>{money(total)}</strong>
          </div>
          <button className="btn btn-dark" onClick={placeOrder}>
            Place order
          </button>
          {message && <p className="message">{message}</p>}
        </div>
      </div>
    </section>
  );
}

function AuthPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const authUser = useSelector((state) => state.auth.user);
  const authError = useSelector((state) => state.auth.error);
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  useEffect(() => {
    if (authUser) navigate("/products");
  }, [authUser, navigate]);

  async function submit(event) {
    event.preventDefault();
    const action = mode === "login" ? loginUser(form) : registerUser(form);
    const result = await dispatch(action);
    if (result.meta.requestStatus === "fulfilled") {
      navigate("/products");
    }
  }

  return (
    <section className="auth-layout">
      <div className="auth-panel panel">
        <p className="eyebrow">
          {mode === "login" ? "Welcome back" : "Create account"}
        </p>
        <h2>
          {mode === "login"
            ? "Login to continue shopping"
            : "Register for a storefront demo"}
        </h2>
        <form className="auth-form" onSubmit={submit}>
          {mode === "register" && (
            <input
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              placeholder="Name"
            />
          )}
          <input
            value={form.email}
            onChange={(event) =>
              setForm({ ...form, email: event.target.value })
            }
            placeholder="Email"
          />
          <input
            type="password"
            value={form.password}
            onChange={(event) =>
              setForm({ ...form, password: event.target.value })
            }
            placeholder="Password"
          />
          {authError && <p className="error-text">{authError}</p>}
          <button className="btn btn-dark" type="submit">
            {mode === "login" ? "Login" : "Register"}
          </button>
        </form>
        <button
          className="text-btn"
          onClick={() => setMode(mode === "login" ? "register" : "login")}
        >
          {mode === "login" ? "Need an account?" : "Already have an account?"}
        </button>
        <div className="seed-accounts">
          <p>Demo accounts</p>
          <span>admin@fastbed.local / Admin@123</span>
          <span>demo@fastbed.local / Demo@123</span>
        </div>
      </div>
    </section>
  );
}

function AdminPage() {
  const authUser = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    category: "Wearables",
    image: "",
    stock: 0,
    featured: false,
    brand: "FastBed",
  });

  useEffect(() => {
    async function load() {
      const [productData, orderData] = await Promise.all([
        api.get("/products"),
        api.get("/admin/orders").catch(() => ({ data: { orders: [] } })),
      ]);
      setProducts(productData.data.products);
      setOrders(orderData.data.orders);
    }
    load();
  }, [dispatch]);

  if (authUser?.role !== "admin") {
    return (
      <section className="panel">
        <h2>Admin only</h2>
        <p>Sign in with the admin account to manage catalog and orders.</p>
      </section>
    );
  }

  async function submit(event) {
    event.preventDefault();
    await dispatch(createProduct(form));
    setForm({
      name: "",
      description: "",
      price: "",
      category: "Wearables",
      image: "",
      stock: 0,
      featured: false,
      brand: "FastBed",
    });
    const { data } = await api.get("/products");
    setProducts(data.products);
  }

  return (
    <section className="page-stack">
      <div className="section-head compact">
        <div>
          <p className="eyebrow">Admin dashboard</p>
          <h2>Inventory management and order processing</h2>
        </div>
      </div>

      <div className="admin-grid">
        <form className="panel admin-form" onSubmit={submit}>
          <h3>Add product</h3>
          {["name", "description", "price", "image", "brand"].map((field) => (
            <input
              key={field}
              value={form[field]}
              onChange={(event) =>
                setForm({ ...form, [field]: event.target.value })
              }
              placeholder={field}
            />
          ))}
          <select
            value={form.category}
            onChange={(event) =>
              setForm({ ...form, category: event.target.value })
            }
          >
            {categories.slice(1).map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <input
            type="number"
            value={form.stock}
            onChange={(event) =>
              setForm({ ...form, stock: Number(event.target.value) })
            }
            placeholder="stock"
          />
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(event) =>
                setForm({ ...form, featured: event.target.checked })
              }
            />
            Featured product
          </label>
          <button className="btn btn-dark" type="submit">
            Create product
          </button>
        </form>

        <div className="panel admin-list">
          <h3>Current products</h3>
          {products.slice(0, 8).map((product) => (
            <div className="admin-item" key={product._id}>
              <strong>{product.name}</strong>
              <span>
                {money(product.price)} · {product.stock} stock
              </span>
            </div>
          ))}

          <h3>Orders</h3>
          {orders.length === 0 ? (
            <p>No orders yet.</p>
          ) : (
            orders.slice(0, 8).map((order) => (
              <div className="admin-item" key={order._id}>
                <strong>{order.email}</strong>
                <span>
                  {money(order.total)} · {order.orderStatus}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const dispatch = useDispatch();
  const authUser = useSelector((state) => state.auth.user);

  return (
    <Shell>
      <Routes>
        <Route
          path="/"
          element={
            <>
              <Hero />
              <ProductsPage />
            </>
          }
        />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route
          path="*"
          element={
            <section className="panel">
              <h2>Page not found</h2>
              <Link to="/">Return home</Link>
            </section>
          }
        />
      </Routes>
      {authUser && (
        <button className="floating-logout" onClick={() => dispatch(logout())}>
          Logout
        </button>
      )}
    </Shell>
  );
}
