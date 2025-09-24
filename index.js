const express = require("express");
const { sequelize, Test } = require("./models")  // Correct import
const cors = require('cors');
const session = require('express-session');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const app = express();
const path = require('path');
const { staffuser } = require("./models")
require("dotenv").config();
const cookieParser = require("cookie-parser");




// app.use(express.json());
app.use(express.json());
app.use(cookieParser());

// app.use(passport.initialize());
// app.use(passport.session());



// const allowedOrigins = [
//   "https://100billionoms.com",
//   "http://localhost:3000",
//   "http://localhost:3001",
//   "https://team.100billion.in",
//   "https://admin.100billion.in",
// 	"http://admin.100billion.in",
//   "https://radicalsportsindia.com",
// ];

// // Middleware for CORS
// app.use(
//   cors({
//     origin: function (origin, callback) {
//       // Allow requests from Postman or other no-origin environments
//       if (!origin || allowedOrigins.includes(origin)) {
//         callback(null, true);
//       } else {
//         callback(new Error("Not allowed by CORS"));
//       }
//     },
//     credentials: true, // Allow credentials (cookies, headers, etc.)
//   })
// );
//app.use(cors({
//  origin: true,
// credentials: true
//}));

const allowedOrigins = [
  "https://preview.100billiontech.com",
  "https://admin.100billiontech.com",
  "https://frontend.100billiontech.com",
  "https://e.100billionoms.com",
  "https://a.100billionoms.com",
  "http://localhost:3000",
  "http://localhost:3001",
  "https://nishafruits.com",
  "https://onlineindia.tech",
  "https://orabike.in",
  "https://thehappyplate.shop",
  "https://store.100billiontech.com",
  "https://business.100billionoms.com",
  "https://hiramanie.in",
  "https://foreverspeedskatingacademy.com",
  "https://css.100billiontech.com",
  "https://vibefragrances.in",
  "http://vibefragrances.in"
];

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true
};

app.use(cors(corsOptions));





app.get("/", (req, res) => {

  res.send({ msg: "Welcome to the base API point!" });
});

// passport.use(new GoogleStrategy({
//   clientID: process.env.GOOGLE_CLIENT_ID,
//   clientSecret: process.env.GOOGLE_CLIENT_SECRET,
//   callbackURL: '/api/google/callback'
// }, async (accessToken, refreshToken, profile, done) => {
//   try {
//     let user = await staffuser.findOne({ where: { googleId: profile.id } });
//     if (!user) {
//       user = await staffuser.create({
//         username: profile.displayName,
//         email: profile.emails[0].value,
//         firstName: profile.name.givenName,
//         lastName: profile.name.familyName,
//         googleId: profile.id
//       });
//     }
//     done(null, user);
//   } catch (error) {
//     done(error, null);
//   }
// }));

// passport.serializeUser((user, done) => {
//   done(null, user.id);
// });

// passport.deserializeUser(async (id, done) => {
//   try {
//     const user = await User.findByPk(id);
//     done(null, user);
//   } catch (error) {
//     done(error, null);
//   }
// });

app.use(session({ secret: process.env.SESSION_SECRET, resave: false, saveUninitialized: true }));

const AdminLoginRoute = require("./Routes/adminlogin.route")
app.use("/login", AdminLoginRoute);

const AdminRegisterRoute = require("./Routes/adminregister.route")
app.use("/register", AdminRegisterRoute);


const userLoginRoute = require("./Routes/userlogin.route")
app.use("/loginuser", userLoginRoute);


const UserRegisterRoute = require("./Routes/userregister.route")
app.use("/registeruser", UserRegisterRoute);

const CategoryRoute = require("./Routes/category.route")
app.use("/category", CategoryRoute);

const AttributeRoute = require("./Routes/attritube.routes")
app.use("/attribute", AttributeRoute);

const TermsRoute = require("./Routes/terms.route")
app.use("/terms", TermsRoute);

const SimpleProductRoute = require("./Routes/simpleproduct.route")
app.use("/simple-product", SimpleProductRoute);

const VariableProductRoute = require("./Routes/variableproduct.route")
app.use("/variable-product", VariableProductRoute);

const AffiliateProductRoute = require("./Routes/affiliateproduct.route")
app.use("/affiliate-product", AffiliateProductRoute);

const GroupedProductRoute = require("./Routes/groupedproduct.route")
app.use("/grouped-product", GroupedProductRoute);

const PincodeRoute = require("./Routes/pincode.route")
app.use("/pincode", PincodeRoute);

const DeliveryRoute = require("./Routes/delivery.route")
app.use("/delivery", DeliveryRoute);

const CouponRoute = require("./Routes/coupon.route")
app.use("/coupon", CouponRoute);

const DeliveryPriceRoute = require("./Routes/deliveryprice.route")
app.use("/delivery-price", DeliveryPriceRoute);

const ImageRoute = require("./Routes/eqipmentimage.routes");
app.use("/api/images", ImageRoute);


const UnitRoute = require("./Routes/unit.route")
app.use("/unit", UnitRoute);

const CartRoute = require("./Routes/cart.route")
app.use("/cart", CartRoute);

const CouponUsageRoute = require("./Routes/couponUsage.routes")
app.use("/couponusage", CouponUsageRoute)

const AddressRoute = require("./Routes/address.route")
app.use("/address", AddressRoute);

const PaymentRoute = require("./Routes/payment.route")
app.use("/payment", PaymentRoute);

const RemarkRoute = require("./Routes/remark.routes")
app.use("/note", RemarkRoute)

const CustomerRoute = require("./Routes/customer.route.js")
app.use("/api/customer", CustomerRoute)

const ExpenseRoute = require("./Routes/expense.route.js")
app.use("/api/expenses", ExpenseRoute)

const NewInvoiceRoute = require("./Routes/new_invoice.route");
app.use("/newinvoice", NewInvoiceRoute)

const FirebaseRoute = require("./Routes/firebase.route.js");
app.use("/firebase", FirebaseRoute)

const EnquiryRoute = require('./Routes/enquiry.route');
app.use('/leads', EnquiryRoute);

const RemarkCommissionRoute = require("./Routes/remarkcommission.route.js")
app.use("/notec", RemarkCommissionRoute)

const SliderRoute = require("./Routes/slider.route.js")
app.use("/slider", SliderRoute)

const NewArrivalRoute = require("./Routes/newarrival.route.js")
app.use("/newarrival", NewArrivalRoute)

const MarqueeRoute = require("./Routes/marquee.route.js")
app.use("/marquee", MarqueeRoute)

const MemberRegistrationRoute = require("./Routes/memberreg.route.js")
app.use("/member-reg", MemberRegistrationRoute)

const OfferRoute = require("./Routes/offer.route.js")
app.use("/offer", OfferRoute)

// const initializeAutomaticCheckout = require("./Routes/automaticCheckout")
// initializeAutomaticCheckout();

const ExpenseCategoryRoute = require("./Routes/expensecategory.route.js")
app.use("/expense-category", ExpenseCategoryRoute)

const HelpRoute = require("./Routes/help.route.js")
app.use("/help", HelpRoute)

const DeliveryPayBeforeRoute = require("./Routes/delverypaycashbef.route.js")
app.use("/deliverypaybefore", DeliveryPayBeforeRoute)

const FreeDeliveryRoute = require("./Routes/freedelivery.route.js")
app.use("/freedelivery", FreeDeliveryRoute)

const ButtonCartRoute = require("./Routes/buttoncart.routes.js")
app.use("/button", ButtonCartRoute)

const PaymentSettingRoute = require("./Routes/paymentsetting.route.js")
app.use("/paybutton", PaymentSettingRoute)

const GstPayRoute = require("./Routes/gstPay.route.js")
app.use("/gst", GstPayRoute)

const GuestTotalRoute = require("./Routes/guesttotalcart.route.js")
app.use("/guest-total", GuestTotalRoute)

const MetaDetailRoute = require("./Routes/metadetails.route.js")
app.use("/meta", MetaDetailRoute)

const RefererRoute = require("./Routes/referer.route.js")
app.use("/referer", RefererRoute)

const SpotRoute = require("./Routes/Spot.route.js")
app.use("/spot", SpotRoute)

const PairCountRoute = require("./Routes/pairs.route.js")
app.use("/pair", PairCountRoute)
// In your backend
app.get('/logo/:filename', (req, res) => {
  const filePath = path.join(__dirname, 'uploads', 'profile', req.params.filename);
  res.set('Access-Control-Allow-Origin', '*'); // very important
  res.sendFile(filePath);
});


app.use("/uploads", express.static(path.join(__dirname, "Images", "Equipment")));

app.use('/Images', express.static('Images'));

app.use("/Images/Meta", express.static(path.join(__dirname, "Images", "Meta")));

// Example endpoint for image retrieval
app.get('/image/:filename', (req, res) => {
  const { filename } = req.params;
  const filePath = path.join(__dirname, 'uploads', filename);
  res.sendFile(filePath);
});


// app.post('/create-sample', async (req, res) => {
//   await Test.bulkCreate([

//     { user_id: '49', full_name: 'User 49', referred_by: '33' },

//   ]);
//   res.send("Sample users created");
// });

app.get('/downlines/:id', async (req, res) => {
  try {
    const downlines = await sequelize.query(`
      WITH RECURSIVE tree AS (
        SELECT 
          user_id, 
          full_name, 
          referred_by, 
          user_id AS path
        FROM tests
        WHERE referred_by = :userId

        UNION ALL

        SELECT 
          u.user_id, 
          u.full_name, 
          u.referred_by, 
          CONCAT(tree.path, ' , ', u.user_id)
        FROM tests u
       INNER JOIN tree ON u.referred_by = tree.user_id

      )
      SELECT * FROM tree;
    `, {
      replacements: { userId: req.params.id },
      type: sequelize.QueryTypes.SELECT
    });

    res.json(downlines);
  } catch (error) {
    console.error("Error in downline route:", error);
    res.status(500).json({ error: "Internal server error", error: error.message });
  }
});




sequelize.sync().then(() => {
  app.listen(8000, () => {
    console.log("Server started");
  });
  console.log('Database & tables created!');
});

//  sequelize.sync({alter:true}).then(() => {
//  app.listen(8000, () => {
//   console.log("Server started");
//  });
// console.log('Database & tables created!');
//});