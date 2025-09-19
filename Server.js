const express = require("express");
const session = require("express-session");
const bodyParser = require("body-parser");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));
app.use(
  session({
    secret: "travels-secret-key",
    resave: false,
    saveUninitialized: true,
  })
);

// File to store bookings
const bookingsFile = path.join(__dirname, "data", "bookings.json");

// Ensure bookings file exists
if (!fs.existsSync(bookingsFile)) {
  fs.writeFileSync(bookingsFile, "[]");
}

// Load bookings
function loadBookings() {
  return JSON.parse(fs.readFileSync(bookingsFile, "utf8"));
}

// Save bookings
function saveBookings(data) {
  fs.writeFileSync(bookingsFile, JSON.stringify(data, null, 2));
}

// Routes
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Booking submission
app.post("/book", (req, res) => {
  const { name, phone, email, pickup, drop, date } = req.body;
  const bookings = loadBookings();
  const newBooking = {
    id: Date.now(),
    name,
    phone,
    email,
    pickup,
    drop,
    date,
  };
  bookings.push(newBooking);
  saveBookings(bookings);
  res.redirect("/success.html");
});

// Success page
app.get("/success.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "success.html"));
});

// Admin login
app.get("/login", (req, res) => {
  res.send(`
    <html><head><title>Admin Login</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    </head><body class="container py-5">
    <h2>Admin Login</h2>
    <form method="POST" action="/login">
      <div class="mb-3"><label>Username</label><input class="form-control" name="username"></div>
      <div class="mb-3"><label>Password</label><input class="form-control" type="password" name="password"></div>
      <button class="btn btn-primary">Login</button>
    </form>
    </body></html>
  `);
});

app.post("/login", (req, res) => {
  const { username, password } = req.body;
  if (username === "admin" && password === "1234") {
    req.session.admin = true;
    res.redirect("/admin");
  } else {
    res.send("Invalid credentials. <a href='/login'>Try again</a>");
  }
});

// Admin panel
app.get("/admin", (req, res) => {
  if (!req.session.admin) return res.redirect("/login");
  const bookings = loadBookings();
  let rows = bookings
    .map(
      (b) => `
      <tr>
        <td>${b.name}</td>
        <td>${b.phone}</td>
        <td>${b.email}</td>
        <td>${b.pickup}</td>
        <td>${b.drop}</td>
        <td>${b.date}</td>
        <td><a href="/delete/${b.id}" class="btn btn-danger btn-sm">Delete</a></td>
      </tr>`
    )
    .join("");
  res.send(`
    <html>
    <head>
      <title>Admin Panel</title>
      <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    </head>
    <body class="container py-4">
      <h2>Admin Panel - Bookings</h2>
      <table class="table table-bordered">
        <thead><tr>
          <th>Name</th><th>Phone</th><th>Email</th><th>Pickup</th><th>Drop</th><th>Date</th><th>Action</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <a href="/logout" class="btn btn-secondary">Logout</a>
    </body>
    </html>
  `);
});

// Delete booking
app.get("/delete/:id", (req, res) => {
  if (!req.session.admin) return res.redirect("/login");
  let bookings = loadBookings();
  bookings = bookings.filter((b) => b.id != req.params.id);
  saveBookings(bookings);
  res.redirect("/admin");
});

// Logout
app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/login");
});

app.listen(PORT, () =>
  console.log(`🚗 Car Travels app running at http://localhost:${PORT}`)
);
