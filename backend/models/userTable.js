// const Sequelize = require("sequelize");
// const sequelize = require("../util/database");

// const User = sequelize.define("user", {
//   id: {
//     type: Sequelize.INTEGER,
//     autoIncrement: true,
//     primaryKey: true,
//   },
//   name: {
//     type: Sequelize.STRING,
//     allowNull: false,
//   },
//   email: {
//     type: Sequelize.STRING,
//     allowNull: false,
//     unique: true,
//   },
//   password: {
//     type: Sequelize.STRING,
//     allowNull: false,
//   },
//   ispremiumuser: {
//     type: Sequelize.BOOLEAN,
//     defaultValue: false,
//   },
//   totalExpenses: {
//     type: Sequelize.INTEGER,
//     defaultValue: 0,
//     allowNull: false,
//   },
// });

// module.exports = User;


const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  ispremiumuser: { type: Boolean, default: false },
  totalExpenses: { type: Number, default: 0 }
}, {
  timestamps: true,
  toJSON: { virtuals: true }
});

module.exports = mongoose.model("User", userSchema);