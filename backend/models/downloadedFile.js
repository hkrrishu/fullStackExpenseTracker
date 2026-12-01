const Sequelize = require("sequelize");
const sequelize = require("../util/database");

const DownloadedFile = sequelize.define("downloadedFile", {
  id: {
    type: Sequelize.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true,
  },
  fileName: {
    type: Sequelize.STRING,
    allowNull: false,
  },
  fileKey: {
    type: Sequelize.STRING,
    allowNull: false,
  },
});

module.exports = DownloadedFile;
