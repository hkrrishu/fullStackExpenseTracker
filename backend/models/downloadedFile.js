// const Sequelize = require("sequelize");
// const sequelize = require("../util/database");

// const DownloadedFile = sequelize.define("downloadedFile", {
//   id: {
//     type: Sequelize.INTEGER,
//     autoIncrement: true,
//     allowNull: false,
//     primaryKey: true,
//   },
//   fileName: {
//     type: Sequelize.STRING,
//     allowNull: false,
//   },
//   fileKey: {
//     type: Sequelize.STRING,
//     allowNull: false,
//   },
// });

// module.exports = DownloadedFile;



const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  fileName: { type: String, required: true },
  fileKey: { type: String, required: true },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
}, { timestamps: true, toJSON: { virtuals: true } });

module.exports = mongoose.model("DownloadedFile", schema);