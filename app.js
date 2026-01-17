const express=require('express')
const path = require("path");

require("dotenv").config();
const Razorpay = require("razorpay");
const crypto = require("crypto");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});


const bcrypt = require("bcrypt");
const session = require("express-session");


const User = require("./models/User");
const OwnerProfile = require("./models/OwnerProfile");
const Equipment = require("./models/Equipment");
const AdminLog = require("./models/AdminLog");
const Booking = require("./models/Booking");

const connectDB = require("./init/index");
connectDB();

const app=express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
  secret: "servicehub_secret_key",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true }
}));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

function isLoggedIn(req, res, next) {
  if (!req.session.user) {
    return res.redirect("/login");
  }
  next();
}

function isRole(role) {
  return (req, res, next) => {
    if (req.session.user.role !== role) {
      return res.redirect("/login");
    }
    next();
  };
}


app.get("/home",(req,res)=>{
    res.render("home");
})

app.get("/login",(req,res)=>{
    res.render("login.ejs")
})

app.get("/signup",(req,res)=>{
    res.render("signup.ejs")
})

app.post("/signup",async(req,res)=>{
    try {
    const { name, email, phone,city,role, password } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.send("User already exists");
    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({
      name,
      email,
      phone,
      city,
      role,
      password: hashedPassword
    });

      res.redirect("/login");
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
})

app.post("/login", async (req, res) => {
  try {
    const { email, password, role } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.send("User not found");

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.send("Wrong password");

    if (user.role !== role) {
      return res.send("Selected role does not match your account");
    }

    req.session.user = {
      id: user._id,
      role: user.role,
      name: user.name
    };

    if (user.role === "farmer") {
      res.redirect("/farmer/dashboard");
    } else if (user.role === "owner") {
      res.redirect("/owner/dashboard");
    }

  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

app.get("/logout", (req, res) => {
  req.session.destroy(err => {
    if (err) {
      console.error(err);
      return res.redirect("/home");
    }
    res.clearCookie("connect.sid"); // optional but good
    res.redirect("/login");
  });
});


app.get("/farmer/dashboard", async(req, res) => {
  if (!req.session.user || req.session.user.role !== "farmer") {
    return res.redirect("/login");
  }
  res.render("farmer/farmer-dashboard", {
    user: req.session.user
  });
});



app.get("/farmer/book/:id", isLoggedIn, isRole("farmer"), async (req, res) => {
  const equipment = await Equipment.findById(req.params.id);

  if (!equipment) {
    return res.send("Equipment not found");
  }

  res.render("farmer/farmer-book", { equipment });
});

app.get("/farmer/equipment", isLoggedIn, isRole("farmer"), async (req, res) => {
  const query = { status: "available" };

  if (req.session.user.city) {
    query["location.city"] = req.session.user.city;
  }

  const equipment = await Equipment.find(query);

  res.render("farmer/farmer-equipment", {
    equipment,
    city: req.session.user.city,
    user: req.session.user
  });
});




// SHOW form
app.get("/add/equipment", isLoggedIn, isRole("owner"), (req, res) => {
  res.render("owner/add-equipment");
});

// SAVE form
app.post("/add/equipment", isLoggedIn, isRole("owner"), async (req, res) => {
  await Equipment.create({
    title: req.body.title,
    description: req.body.description,
    pricing: {
      perHour: req.body.perHour,
      perDay: req.body.perDay
    },
    location: {
      city: req.body.city
    },
    equipmentType: req.body.equipmentType,
    image: {
      url: req.body.imageUrl
    },
    owner: req.session.user.id
  });

  res.redirect("/owner/dashboard");
});

app.get("/owner/dashboard", isLoggedIn, isRole("owner"), (req, res) => {
  res.render("owner/owner-dashboard", {
    user: req.session.user
  });
});



app.get("/owner/equipment", async (req, res) => {
  if (!req.session.user || req.session.user.role !== "owner") {
    return res.redirect("/login");
  }

  const equipment = await Equipment.find({
    owner: req.session.user.id
  });

  res.render("owner/my-equipment", { equipment });
});

app.post("/confirm-booking", isLoggedIn, async (req, res) => {
  try {
    const {
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature
    } = req.body;

    // 🔐 VERIFY SIGNATURE
    const sign = razorpayOrderId + "|" + razorpayPaymentId;

    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(sign)
      .digest("hex");

    if (expectedSign !== razorpaySignature) {
      return res.json({ success: false, message: "Payment verification failed" });
    }

    // ✅ SAVE BOOKING ONLY AFTER PAYMENT VERIFIED
    const booking = await Booking.create({
      farmerId: req.session.user.id,
      ownerId: req.body.ownerId,
      equipmentId: req.body.equipmentId,
      startTime: req.body.startTime,
      endTime: req.body.endTime,
      totalHours: req.body.totalHours,
      pricePerHour: req.body.pricePerHour,
      totalAmount: req.body.totalAmount,
      paymentMethod: "Razorpay"
    });

    res.json({ success: true, bookingId: booking._id });

  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
});



app.get("/farmer/payment", isLoggedIn, isRole("farmer"), (req, res) => {
  res.render("farmer/farmer-payment", {
    equipmentId: req.query.equipmentId,
    ownerId: req.query.ownerId,
    startTime: req.query.start,
    endTime: req.query.end,
    hours: req.query.hours,
    price: req.query.price,
    total: req.query.total,
    razorpayKey: process.env.RAZORPAY_KEY_ID // ✅ IMPORTANT
  });
});



app.get("/farmer/receipt/:id", isLoggedIn, async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate("equipmentId", "title")
    .populate("farmerId", "name")
    .populate("ownerId", "name"); // ✅ owner is User

  res.render("farmer/farmer-receipt", { booking });
});

app.get("/owner/bookings", isLoggedIn, isRole("owner"), async (req, res) => {
  const bookings = await Booking.find({ ownerId: req.session.user.id })
    .populate("farmerId", "name phone")
    .populate("equipmentId", "title");

  res.render("owner/owner-bookings", { bookings });
});


app.post("/create-razorpay-order", isLoggedIn, isRole("farmer"), async (req, res) => {
  try {
    const options = {
      amount: req.body.amount * 100, // ₹ → paise
      currency: "INR",
      receipt: "receipt_" + Date.now()
    };
    const order = await razorpay.orders.create(options);
    res.json({
      success: true,
      order
    });

  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
});

app.get("/farmer/profile", isLoggedIn, isRole("farmer"), async (req, res) => {
  const user = await User.findById(req.session.user.id);
  res.render("farmer/farmer-profile", { user });
  console.log(user);
});



// Like / Unlike equipment
app.post("/equipment/:id/like", isLoggedIn, isRole("farmer"), async (req, res) => {
  const equipment = await Equipment.findById(req.params.id);
  const userId = req.session.user.id;

  if (!equipment) {
    return res.json({ success: false });
  }

  if (!equipment.likedBy) {
    equipment.likedBy = [];
    equipment.likes = 0;
  }

  const index = equipment.likedBy.indexOf(userId);

  if (index === -1) {
    equipment.likedBy.push(userId);
    equipment.likes++;
  } else {
    equipment.likedBy.splice(index, 1);
    equipment.likes--;
  }

  await equipment.save();

  res.json({
    success: true,
    likes: equipment.likes
  });
});



app.listen(8080, () => {
  console.log("Server running at http://localhost:8080/home");
});