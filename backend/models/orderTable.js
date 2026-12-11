// const Sequelize = require("sequelize");
// const sequelize = require("../util/database");

// const Order = sequelize.define("order", {
//   id: {
//     type: Sequelize.INTEGER,
//     autoIncrement: true,
//     primaryKey: true,
//   },
//   orderid: {
//     type: Sequelize.STRING,
//     allowNull: false,
//   },
//   status: {
//     type: Sequelize.STRING,
//     allowNull: false,
//     defaultValue: "PENDING",
//   },
// });

// module.exports = Order;



const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  orderid: { type: String, required: true },
  status: { type: String, default: "PENDING" },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
}, { timestamps: true, toJSON: { virtuals: true } });

module.exports = mongoose.model("Order", orderSchema);