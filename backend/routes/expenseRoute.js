const express = require("express");
const router = express.Router();
const reportController = require("../controllers/reportController");

const expenseController = require("../controllers/expenseController");
const userauthentication = require("../middleware/auth");

router.post(
  "/addexpense",
  userauthentication.authenticate,
  expenseController.addExpense,
);
router.get(
  "/getexpenses",
  userauthentication.authenticate,
  expenseController.getExpenses,
);
router.delete(
  "/deleteexpense/:id",
  userauthentication.authenticate,
  expenseController.deleteExpense,
);
router.get(
  "/download-report",
  userauthentication.authenticate,
  reportController.generateReport,
);
router.get(
  "/report-history",
  userauthentication.authenticate,
  reportController.getReportHistory,
);
// Download an old report using its ID
router.get(
  "/report-download/:id",
  userauthentication.authenticate,
  reportController.downloadOldReport,
);

module.exports = router;
