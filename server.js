// Spice Route Restaurant - Node.js full-stack demo
// Uses Node's built-in modules and a JSON file as a tiny persistent database.
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, "public");
const DATA_DIR = path.join(ROOT, "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(ORDERS_FILE)) fs.writeFileSync(ORDERS_FILE, "[]", "utf8");

const menu = [
  { id: 1, name: "Paneer Tikka", category: "Starters", price: 189, description: "Smoky paneer, peppers and house spices.", emoji: "🧀", tag: "Bestseller", veg: true },
  { id: 2, name: "Crispy Corn", category: "Starters", price: 149, description: "Golden corn tossed with herbs and chilli.", emoji: "🌽", tag: "Popular", veg: true },
  { id: 3, name: "Butter Paneer", category: "Main Course", price: 269, description: "Paneer in a rich, creamy tomato gravy.", emoji: "🍛", tag: "Chef's pick", veg: true },
  { id: 4, name: "Veg Biryani", category: "Main Course", price: 229, description: "Fragrant basmati rice with vegetables and raita.", emoji: "🍚", tag: "", veg: true },
  { id: 5, name: "Chicken Biryani", category: "Main Course", price: 299, description: "Aromatic dum biryani with tender chicken.", emoji: "🍗", tag: "Popular", veg: false },
  { id: 6, name: "Dal Makhani", category: "Main Course", price: 219, description: "Slow-cooked black lentils finished with butter.", emoji: "🥘", tag: "", veg: true },
  { id: 7, name: "Chocolate Brownie", category: "Desserts", price: 129, description: "Warm chocolate brownie for a sweet finish.", emoji: "🍫", tag: "", veg: true },
  { id: 8, name: "Gulab Jamun", category: "Desserts", price: 89, description: "Soft milk dumplings in cardamom syrup.", emoji: "🍮", tag: "", veg: true },
  { id: 9, name: "Fresh Lime Soda", category: "Drinks", price: 79, description: "Fresh lime, soda and a little sparkle.", emoji: "🍋", tag: "", veg: true },
  { id: 10, name: "Masala Chaas", category: "Drinks", price: 59, description: "Chilled spiced buttermilk.", emoji: "🥛", tag: "", veg: true }
];

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "X-Content-Type-Options": "nosniff" });
  res.end(type.startsWith("application/json") ? JSON.stringify(body) : body);
}
function readOrders() {
  try { return JSON.parse(fs.readFileSync(ORDERS_FILE, "utf8")); }
  catch { return []; }
}
function saveOrders(orders) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), "utf8");
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", chunk => {
      data += chunk;
      if (data.length > 1_000_000) {
        reject(new Error("Request too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try { resolve(JSON.parse(data || "{}")); }
      catch { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}
function clean(value, max = 120) {
  return String(value || "").trim().slice(0, max);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && url.pathname === "/api/health") {
    return send(res, 200, { ok: true, message: "Spice Route API is running" });
  }
  if (req.method === "GET" && url.pathname === "/api/menu") {
    return send(res, 200, menu);
  }
  if (req.method === "POST" && url.pathname === "/api/orders") {
    try {
      const body = await readBody(req);
      const name = clean(body.name, 80);
      const phone = clean(body.phone, 20);
      const address = clean(body.address, 250);
      const items = Array.isArray(body.items) ? body.items : [];
      if (name.length < 2 || !/^[0-9+\-\s]{8,20}$/.test(phone) || address.length < 8 || !items.length) {
        return send(res, 400, { error: "Please provide valid name, phone, address and cart items." });
      }
      const orderItems = [];
      for (const item of items) {
        const product = menu.find(p => p.id === Number(item.id));
        const quantity = Math.max(0, Math.min(20, Number(item.quantity) || 0));
        if (product && quantity) orderItems.push({ id: product.id, name: product.name, price: product.price, quantity });
      }
      if (!orderItems.length) return send(res, 400, { error: "Your cart is empty or invalid." });
      const total = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const order = {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        customer: { name, phone, address },
        items: orderItems,
        total,
        status: "Received"
      };
      const orders = readOrders();
      orders.unshift(order);
      saveOrders(orders);
      return send(res, 201, { message: "Order received successfully!", order: { id: order.id, total, status: order.status } });
    } catch (error) {
      return send(res, 400, { error: error.message || "Could not process order." });
    }
  }

  // Admin endpoint: disabled unless the ADMIN_KEY environment variable is set.
  if (req.method === "GET" && url.pathname === "/api/admin/orders") {
    const key = process.env.ADMIN_KEY;
    if (!key || url.searchParams.get("key") !== key) return send(res, 403, { error: "Forbidden" });
    return send(res, 200, readOrders());
  }

  // Serve frontend files
  let requested;
  try { requested = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname).replace(/^\/+/, ""); }
  catch { return send(res, 400, { error: "Bad request" }); }
  const filePath = path.resolve(PUBLIC, requested);
  if (!filePath.startsWith(PUBLIC + path.sep) && filePath !== path.join(PUBLIC, "index.html")) {
    return send(res, 403, { error: "Forbidden" });
  }
  fs.readFile(filePath, (err, content) => {
    if (err) return send(res, 404, { error: "Page not found" });
    send(res, 200, content, mime[path.extname(filePath)] || "application/octet-stream");
  });
});

server.listen(PORT, () => {
  console.log(`Spice Route is running at http://localhost:${PORT}`);
});