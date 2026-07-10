const fs = require("fs").promises;
const path = require("path");
const { randomUUID } = require("crypto");
const bcrypt = require("bcryptjs");

const dataFile = path.join(__dirname, "local-data.json");
const jwtSafeNow = () => new Date().toISOString();

let seedReady = false;

async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

async function ensureSeedFile() {
  if (seedReady) return;
  try {
    await fs.access(dataFile);
    seedReady = true;
    return;
  } catch {
    const seedState = {
      users: [
        {
          _id: randomUUID(),
          name: "Admin User",
          email: "admin@fastbed.local",
          passwordHash: await hashPassword("Admin@123"),
          role: "admin",
          createdAt: jwtSafeNow(),
        },
        {
          _id: randomUUID(),
          name: "Demo User",
          email: "demo@fastbed.local",
          passwordHash: await hashPassword("Demo@123"),
          role: "user",
          createdAt: jwtSafeNow(),
        },
      ],
      products: [
        {
          _id: randomUUID(),
          name: "PulseFit Smart Watch",
          description:
            "Health-focused smartwatch with heart-rate and activity tracking.",
          price: 129.99,
          category: "Wearables",
          image:
            "https://images.unsplash.com/photo-1516574187841-cb9cc2ca948b?auto=format&fit=crop&w=1200&q=80",
          stock: 48,
          featured: true,
          brand: "FastBed",
          createdAt: jwtSafeNow(),
          updatedAt: jwtSafeNow(),
        },
        {
          _id: randomUUID(),
          name: "Studio Wireless Headphones",
          description:
            "Noise-isolating over-ear headphones for long work sessions.",
          price: 89.99,
          category: "Audio",
          image:
            "https://images.unsplash.com/photo-1518441902117-f0a7f7f0d0d7?auto=format&fit=crop&w=1200&q=80",
          stock: 72,
          featured: true,
          brand: "FastBed",
          createdAt: jwtSafeNow(),
          updatedAt: jwtSafeNow(),
        },
        {
          _id: randomUUID(),
          name: "ModDesk Mechanical Keyboard",
          description:
            "Compact keyboard with hot-swappable switches and RGB lighting.",
          price: 109,
          category: "Accessories",
          image:
            "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1200&q=80",
          stock: 31,
          featured: false,
          brand: "FastBed",
          createdAt: jwtSafeNow(),
          updatedAt: jwtSafeNow(),
        },
        {
          _id: randomUUID(),
          name: "Campus Tote Bag",
          description:
            "Minimal carry bag built for daily essentials and laptop storage.",
          price: 39.5,
          category: "Lifestyle",
          image:
            "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1200&q=80",
          stock: 100,
          featured: true,
          brand: "FastBed",
          createdAt: jwtSafeNow(),
          updatedAt: jwtSafeNow(),
        },
        {
          _id: randomUUID(),
          name: "Aurora Desk Lamp",
          description:
            "Warm LED desk lamp with dimming controls for evening work sessions.",
          price: 54,
          category: "Lifestyle",
          image:
            "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80",
          stock: 26,
          featured: false,
          brand: "FastBed",
          createdAt: jwtSafeNow(),
          updatedAt: jwtSafeNow(),
        },
        {
          _id: randomUUID(),
          name: "Orbit Laptop Sleeve",
          description:
            "Slim protective sleeve with water-resistant fabric and soft lining.",
          price: 34.5,
          category: "Accessories",
          image:
            "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&q=80",
          stock: 60,
          featured: false,
          brand: "FastBed",
          createdAt: jwtSafeNow(),
          updatedAt: jwtSafeNow(),
        },
      ],
      orders: [],
      hospitals: [],
    };
    const raw = await fs.readFile(dataFile, "utf8");
    const parsed = raw ? JSON.parse(raw) : {};
    if ((parsed.users || []).length > 0 && (parsed.products || []).length > 0) {
      seedReady = true;
      return;
    }
    await fs.mkdir(path.dirname(dataFile), { recursive: true });
    await fs.writeFile(dataFile, JSON.stringify(seedState, null, 2));
    seedReady = true;
  }
}

async function readState() {
  await ensureSeedFile();
  const raw = await fs.readFile(dataFile, "utf8");
  return JSON.parse(raw || "{}");
}

async function writeState(state) {
  await fs.writeFile(dataFile, JSON.stringify(state, null, 2));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

async function listUsers() {
  const state = await readState();
  return clone(state.users || []);
}

async function findUserByEmail(email) {
  const state = await readState();
  const user = (state.users || []).find(
    (entry) => entry.email.toLowerCase() === email.toLowerCase(),
  );
  return user ? clone(user) : null;
}

async function findUserById(id) {
  const state = await readState();
  const user = (state.users || []).find((entry) => entry._id === id);
  return user ? clone(user) : null;
}

async function createUser({ name, email, password, role = "user" }) {
  const state = await readState();
  const users = state.users || [];
  const duplicate = users.find(
    (entry) => entry.email.toLowerCase() === email.toLowerCase(),
  );
  if (duplicate) {
    const error = new Error("A user with that email already exists");
    error.code = "DUPLICATE_USER";
    throw error;
  }

  const user = {
    _id: randomUUID(),
    name,
    email,
    passwordHash: await hashPassword(password),
    role,
    createdAt: jwtSafeNow(),
  };

  users.push(user);
  state.users = users;
  await writeState(state);
  return clone(user);
}

async function authenticateUser(email, password) {
  const state = await readState();
  const user = (state.users || []).find(
    (entry) => entry.email.toLowerCase() === email.toLowerCase(),
  );
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  return ok ? clone(user) : null;
}

async function listProducts() {
  const state = await readState();
  return clone(state.products || []);
}

async function findProductById(id) {
  const state = await readState();
  const product = (state.products || []).find((entry) => entry._id === id);
  return product ? clone(product) : null;
}

async function createProduct(data) {
  const state = await readState();
  const product = {
    _id: randomUUID(),
    name: data.name,
    description: data.description,
    price: Number(data.price),
    category: data.category,
    image: data.image || "",
    stock: Number(data.stock),
    featured: Boolean(data.featured),
    brand: data.brand || "FastBed",
    createdAt: jwtSafeNow(),
    updatedAt: jwtSafeNow(),
  };
  state.products = [product, ...(state.products || [])];
  await writeState(state);
  return clone(product);
}

async function updateProduct(id, data) {
  const state = await readState();
  const products = state.products || [];
  const index = products.findIndex((entry) => entry._id === id);
  if (index === -1) return null;
  products[index] = {
    ...products[index],
    ...data,
    price: Number(data.price),
    stock: Number(data.stock),
    featured: Boolean(data.featured),
    updatedAt: jwtSafeNow(),
  };
  state.products = products;
  await writeState(state);
  return clone(products[index]);
}

async function deleteProduct(id) {
  const state = await readState();
  const products = state.products || [];
  const nextProducts = products.filter((entry) => entry._id !== id);
  const deleted = nextProducts.length !== products.length;
  state.products = nextProducts;
  await writeState(state);
  return deleted;
}

async function listOrders() {
  const state = await readState();
  return clone(state.orders || []);
}

async function listOrdersByUserId(userId) {
  const state = await readState();
  return clone((state.orders || []).filter((entry) => entry.userId === userId));
}

async function findOrderById(id) {
  const state = await readState();
  const order = (state.orders || []).find((entry) => entry._id === id);
  return order ? clone(order) : null;
}

async function createOrder(data) {
  const state = await readState();
  const order = {
    _id: randomUUID(),
    userId: data.userId,
    email: data.email,
    items: data.items,
    shippingAddress: data.shippingAddress,
    paymentMethod: data.paymentMethod,
    paymentStatus: data.paymentStatus || "pending",
    orderStatus: data.orderStatus || "processing",
    subtotal: Number(data.subtotal || 0),
    shippingCost: Number(data.shippingCost || 0),
    tax: Number(data.tax || 0),
    total: Number(data.total || 0),
    createdAt: jwtSafeNow(),
    updatedAt: jwtSafeNow(),
  };
  state.orders = [order, ...(state.orders || [])];
  await writeState(state);
  return clone(order);
}

async function updateOrder(id, data) {
  const state = await readState();
  const orders = state.orders || [];
  const index = orders.findIndex((entry) => entry._id === id);
  if (index === -1) return null;
  orders[index] = {
    ...orders[index],
    ...data,
    updatedAt: jwtSafeNow(),
  };
  state.orders = orders;
  await writeState(state);
  return clone(orders[index]);
}

async function listHospitals() {
  const state = await readState();
  return clone(state.hospitals || []);
}

async function findHospitalById(id) {
  const hospitals = await listHospitals();
  return hospitals.find((entry) => entry._id === id) || null;
}

async function createHospital(hospitalData) {
  const state = await readState();
  const hospital = {
    _id: randomUUID(),
    ...hospitalData,
    images: Array.isArray(hospitalData.images) ? hospitalData.images : [],
    request: Array.isArray(hospitalData.request) ? hospitalData.request : [],
  };
  state.hospitals = [...(state.hospitals || []), hospital];
  await writeState(state);
  return clone(hospital);
}

async function updateHospital(id, changes) {
  const state = await readState();
  const hospitals = state.hospitals || [];
  const index = hospitals.findIndex((entry) => entry._id === id);
  if (index === -1) return null;
  hospitals[index] = {
    ...hospitals[index],
    ...changes,
    _id: hospitals[index]._id,
    request: hospitals[index].request || [],
  };
  state.hospitals = hospitals;
  await writeState(state);
  return clone(hospitals[index]);
}

async function addHospitalRequest(id, requestData) {
  const state = await readState();
  const hospital = (state.hospitals || []).find((entry) => entry._id === id);
  if (!hospital) return null;
  hospital.request = hospital.request || [];
  hospital.request.push({ ...requestData, _id: randomUUID() });
  await writeState(state);
  return clone(hospital);
}

async function removeHospitalRequest(hospitalId, requestId) {
  const state = await readState();
  const hospital = (state.hospitals || []).find(
    (entry) => entry._id === hospitalId,
  );
  if (!hospital) return null;
  hospital.request = (hospital.request || []).filter(
    (entry) => entry._id !== requestId,
  );
  await writeState(state);
  return clone(hospital);
}

module.exports = {
  addHospitalRequest,
  authenticateUser,
  createHospital,
  createOrder,
  createProduct,
  createUser,
  deleteProduct,
  findHospitalById,
  findOrderById,
  findProductById,
  findUserByEmail,
  findUserById,
  listHospitals,
  listOrders,
  listOrdersByUserId,
  listProducts,
  listUsers,
  removeHospitalRequest,
  updateHospital,
  updateOrder,
  updateProduct,
};
