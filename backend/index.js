require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

// OLD MYSQL IMPORTS
// const Expense = require("./models/expenseTable");
// const User = require("./models/userTable");
// const Order = require("./models/orderTable");
// const ForgotPasswordRequest = require("./models/forgotPasswordRequest");
// const DownloadedFile = require("./models/downloadedFile");
// const sequelize = require("./util/database");

// NEW MONGODB CONNECTION
const connectDB = require("./util/database");

const expenseRoutes = require("./routes/expenseRoute");
const purchaseRoutes = require("./routes/purchaseRoute");
const premiumRoutes = require("./routes/premiumRoute");
const userRoutes = require("./routes/userRoute");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../frontend")));

app.use("/user", userRoutes);
app.use("/expense", expenseRoutes);
app.use("/purchase", purchaseRoutes);
app.use("/premium", premiumRoutes);

// OLD SEQUELIZE ASSOCIATIONS

/*
User.hasMany(Expense);
Expense.belongsTo(User);

User.hasMany(Order);
Order.belongsTo(User);

User.hasMany(ForgotPasswordRequest);
ForgotPasswordRequest.belongsTo(User);

User.hasMany(DownloadedFile);
DownloadedFile.belongsTo(User);
*/

const PORT = process.env.PORT || 3000;

// OLD MYSQL CONNECTION

/*
sequelize
  .sync()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((err) => console.log(err));
*/

// NEW MONGODB CONNECTION

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((err) => console.log(err));