const Expense = require("../models/expenseTable");

const { uploadToS3, getDownloadUrl } = require("../services/s3Service");

const DownloadedFile = require("../models/downloadedFile");

// API 1: Generate a new expense report
const generateReport = async (req, res) => {
  try {
    // Step 1: Check whether user is premium
    if (!req.user.ispremiumuser) {
      return res.status(401).json({
        success: false,
        message: "Only premium users can download reports",
      });
    }

    // Step 2: Fetch all expenses of logged-in user
    /*
const expenses = await Expense.findAll({
  where: {
    userId: req.user.id
  }
});
*/

const expenses = await Expense.find({
  userId: req.user.id
});
    // Step 3: Create CSV content
    let csv = "Date,Description,Category,Amount\n";

    expenses.forEach((expense) => {
      const row = [
        expense.createdAt,
        expense.description,
        expense.category,
        expense.expenseamount,
      ];

      const escapedRow = row.map((value) => {
        return `"${String(value ?? "").replace(/"/g, '""')}"`;
      });

      csv += escapedRow.join(",") + "\n";
    });

    // Step 4: Create unique file name and S3 key
    const fileName = `expense-report-${Date.now()}.csv`;
    const fileKey = `reports/user-${req.user.id}/${fileName}`;

    // Step 5: Upload CSV to S3
    const result = await uploadToS3(fileKey, Buffer.from(csv, "utf-8"));

    // Step 6: Save report details in MySQL
    await DownloadedFile.create({
      fileName: fileName,
      fileKey: fileKey,
      userId: req.user.id,
    });

    // Step 7: Send download URL
    return res.status(200).json({
      success: true,
      message: "Report generated successfully",
      fileUrl: result.url,
    });
  } catch (err) {
    console.log(err);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while generating report",
    });
  }
};

// API 2: Get previously generated reports
const getReportHistory = async (req, res) => {
  try {
    // Step 1: Check whether user is premium
    if (!req.user.ispremiumuser) {
      return res.status(401).json({
        success: false,
        message: "Only premium users can view report history",
      });
    }

    // Step 2: Fetch this user's reports
    /*
const reports = await DownloadedFile.findAll({
  where: {
    userId: req.user.id
  },
  order: [["createdAt", "DESC"]]
});
*/

const reports = await DownloadedFile.find({
  userId: req.user.id
}).sort({ createdAt: -1 });

    // Step 3: Send reports to frontend
    return res.status(200).json({
      success: true,
      reports: reports,
    });
  } catch (err) {
    console.log(err);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch report history",
    });
  }
};

// API 3: Download an old report
const downloadOldReport = async (req, res) => {
  try {
    // Step 1: Check whether user is premium
    if (!req.user.ispremiumuser) {
      return res.status(401).json({
        success: false,
        message: "Only premium users can download reports",
      });
    }

    // Step 2: Find the report belonging to this user
    /*
const report = await DownloadedFile.findOne({
  where: {
    id: req.params.id,
    userId: req.user.id
  }
});
*/

const report = await DownloadedFile.findOne({
  _id: req.params.id,
  userId: req.user.id
});
    // Step 3: Check whether report exists
    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      });
    }

    // Step 4: Generate a fresh S3 download URL
    const fileUrl = await getDownloadUrl(report.fileKey);

    // Step 5: Send URL to frontend
    return res.status(200).json({
      success: true,
      fileUrl: fileUrl,
    });
  } catch (err) {
    console.log(err);

    return res.status(500).json({
      success: false,
      message: "Unable to download report",
    });
  }
};

module.exports = {
  generateReport,
  getReportHistory,
  downloadOldReport,
};
