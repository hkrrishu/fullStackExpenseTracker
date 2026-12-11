// const Sequelize = require("sequelize");
// const sequelize = require("../util/database");

// const ForgotPasswordRequest = sequelize.define("forgotPasswordRequest", {
//   id: {
//     type: Sequelize.UUID,
//     defaultValue: Sequelize.UUIDV4,
//     primaryKey: true,
//   },
//   isactive: {
//     type: Sequelize.BOOLEAN,
//     defaultValue: true,
//   },
// });

// module.exports = ForgotPasswordRequest;


const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  _id: String,
  isactive: { type: Boolean, default: true },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model("ForgotPasswordRequest", schema);