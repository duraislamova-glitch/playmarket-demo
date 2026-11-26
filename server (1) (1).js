const express = require("express");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(express.json({ limit: "1mb" }));

const DATA_FILE = path.join(__dirname, "data.json");
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";

function loadData() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); }
  catch { return { balances: { buyer: 50000, seller: 0 }, listings: [], orders: [], messages: [] }; }
}
let data = loadData();
let adminToken = null;

function save() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}
function requireAdmin(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  if (!adminToken || token !== adminToken) return res.status(401).json({ error: "Admin login required" });
  next();
}
app.get("/api/health", (_req, res) => res.json({ ok: true, service: "Playmarket demo API" }));
app.get("/api/state", (_req, res) => res.json({
  balances: data.balances,
  listings: data.listings,
  orders: data.orders,
  messages: data.messages
}));
app.post("/api/admin/login", (req, res) => {
  if (!ADMIN_PASSWORD) return res.status(503).json({ error: "Set ADMIN_PASSWORD in hosting environment first" });
  if (!req.body || req.body.password !== ADMIN_PASSWORD) return res.status(401).json({ error: "Incorrect password" });
  adminToken = crypto.randomBytes(32).toString("hex");
  res.json({ token: adminToken });
});
app.post("/api/admin/balance", requireAdmin, (req, res) => {
  const { profile, amount } = req.body || {};
  if (!["buyer", "seller"].includes(profile) || !Number.isFinite(amount)) return res.status(400).json({ error: "Use profile buyer/seller and numeric amount" });
  data.balances[profile] = amount;
  save();
  res.json({ balances: data.balances });
});
app.post("/api/listings", (req, res) => {
  const { title, description = "", price } = req.body || {};
  if (!title || !Number.isFinite(price) || price <= 0) return res.status(400).json({ error: "Title and positive price required" });
  const listing = { id: crypto.randomUUID(), title, description, price, status: "available", createdAt: new Date().toISOString() };
  data.listings.unshift(listing); save(); res.status(201).json(listing);
});
app.post("/api/orders", (req, res) => {
  const { listingId, buyer = "buyer" } = req.body || {};
  const listing = data.listings.find(x => x.id === listingId && x.status === "available");
  if (!listing) return res.status(404).json({ error: "Listing unavailable" });
  const order = { id: crypto.randomUUID(), listingId, buyer, seller: "seller", price: listing.price, status: "created", createdAt: new Date().toISOString() };
  listing.status = "reserved"; data.orders.unshift(order); save(); res.status(201).json(order);
});
function orderAction(req, res, action) {
  const order = data.orders.find(x => x.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found" });
  const transitions = {
    accept: ["created", "accepted"],
    markTransfer: ["accepted", "transfer_marked"],
    confirmReceipt: ["transfer_marked", "completed"],
    cancel: ["created", "cancelled"]
  };
  const [from, to] = transitions[action];
  if (order.status !== from) return res.status(409).json({ error: "Invalid order status", status: order.status });
  order.status = to; order.updatedAt = new Date().toISOString(); save(); res.json(order);
}
app.post("/api/orders/:id/accept", (req, res) => orderAction(req, res, "accept"));
app.post("/api/orders/:id/markTransfer", (req, res) => orderAction(req, res, "markTransfer"));
app.post("/api/orders/:id/confirmReceipt", (req, res) => orderAction(req, res, "confirmReceipt"));
app.post("/api/orders/:id/cancel", (req, res) => orderAction(req, res, "cancel"));
app.post("/api/messages", (req, res) => {
  const { text, sender = "visitor" } = req.body || {};
  if (!text || typeof text !== "string") return res.status(400).json({ error: "Message text required" });
  const message = { id: crypto.randomUUID(), sender, text: text.slice(0, 2000), createdAt: new Date().toISOString() };
  data.messages.push(message); save(); res.status(201).json(message);
});
app.listen(PORT, () => console.log(`Demo API listening on ${PORT}`));
