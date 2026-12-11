
require("dotenv").config();

const mysql = require("mysql2/promise");
const mongoose = require("mongoose");

const User = require("./models/userTable");
const Expense = require("./models/expenseTable");
const Order = require("./models/orderTable");
const DownloadedFile = require("./models/downloadedFile");
const ForgotPasswordRequest = require("./models/forgotPasswordRequest");

const migrateData = async () => {
  let connection;
  let session;

  try {
    // Connect to MySQL
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    console.log("MySQL connected");

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected");

    // Fetch existing MySQL data
    const [users] = await connection.query("SELECT * FROM users");
    const [expenses] = await connection.query("SELECT * FROM expenses");
    const [orders] = await connection.query("SELECT * FROM orders");

    const [reports] = await connection.query(
      "SELECT * FROM downloadedFiles"
    );

    const [requests] = await connection.query(
      "SELECT * FROM forgotPasswordRequests"
    );

    // Initialize collections and indexes
    await Promise.all([
      User.init(),
      Expense.init(),
      Order.init(),
      DownloadedFile.init(),
      ForgotPasswordRequest.init()
    ]);

    // Store old ID and new ID relationships
    const userIdMap = new Map();

    session = await mongoose.startSession();

    await session.withTransaction(async () => {

      // Prevent duplicate migration
      for (const Model of [
        User, Expense, Order,
        DownloadedFile, ForgotPasswordRequest
      ]) {
        const count = await Model.countDocuments()
          .session(session);

        if (count > 0) {
          throw new Error(
            "Target database is not empty. Use a fresh database."
          );
        }
      }

      userIdMap.clear();

      // 1. Migrate users
      for (const user of users) {
        const [newUser] = await User.create([{
          name: user.name,
          email: user.email,
          password: user.password,
          ispremiumuser: Boolean(user.ispremiumuser),
          totalExpenses: user.totalExpenses,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        }], { session });

        userIdMap.set(user.id, newUser._id);
      }

      // Helper function to convert user IDs
      const getUserId = (oldId) => {
        const newId = userIdMap.get(oldId);

        if (!newId) {
          throw new Error("User not found: " + oldId);
        }

        return newId;
      };

      // 2. Migrate expenses
      for (const expense of expenses) {
        await Expense.create([{
          expenseamount: expense.expenseamount,
          description: expense.description,
          category: expense.category,
          userId: getUserId(expense.userId),
          createdAt: expense.createdAt,
          updatedAt: expense.updatedAt
        }], { session });
      }

      // 3. Migrate orders
      for (const order of orders) {
        await Order.create([{
          orderid: order.orderid,
          status: order.status,
          userId: getUserId(order.userId),
          createdAt: order.createdAt,
          updatedAt: order.updatedAt
        }], { session });
      }

      // 4. Migrate downloaded reports
      for (const report of reports) {
        await DownloadedFile.create([{
          fileName: report.fileName,
          fileKey: report.fileKey,
          userId: getUserId(report.userId),
          createdAt: report.createdAt,
          updatedAt: report.updatedAt
        }], { session });
      }

      // 5. Migrate password reset requests
      for (const request of requests) {
        await ForgotPasswordRequest.create([{
          _id: request.id,
          isactive: false,
          userId: getUserId(request.userId),
          createdAt: request.createdAt,
          updatedAt: request.updatedAt
        }], { session });
      }
    });

    console.log("Users migrated:", users.length);
    console.log("Expenses migrated:", expenses.length);
    console.log("Orders migrated:", orders.length);
    console.log("Reports migrated:", reports.length);
    console.log("Reset requests migrated:", requests.length);

    console.log("Migration completed successfully!");

  } catch (err) {
    console.error("Migration failed:", err.message);
    process.exitCode = 1;

  } finally {
    if (session) await session.endSession();
    if (connection) await connection.end();

    await mongoose.disconnect();
  }
};

migrateData();
