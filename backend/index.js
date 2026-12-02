require("dotenv").config();
const express = require("express");
const cors = require("cors");
const Expense = require("./models/expenseTable");
const User = require("./models/userTable");
const expenseRoutes = require("./routes/expenseRoute");
const Order = require("./models/orderTable");
const purchaseRoutes = require("./routes/purchaseRoute");
const premiumRoutes = require("./routes/premiumRoute");
const ForgotPasswordRequest = require("./models/forgotPasswordRequest");
const DownloadedFile = require("./models/downloadedFile");
const path = require("path");

const app = express();

const sequelize = require("./util/database");
const userRoutes = require("./routes/userRoute");

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../frontend")));

app.use("/user", userRoutes);
app.use("/expense", expenseRoutes);
app.use("/purchase", purchaseRoutes);
app.use("/premium", premiumRoutes);

User.hasMany(Expense);
Expense.belongsTo(User);

User.hasMany(Order);
Order.belongsTo(User);

User.hasMany(ForgotPasswordRequest);
ForgotPasswordRequest.belongsTo(User);

User.hasMany(DownloadedFile);
DownloadedFile.belongsTo(User);

const PORT = process.env.PORT || 3000;
sequelize
  .sync({ alter: true })
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((err) => console.log(err));
