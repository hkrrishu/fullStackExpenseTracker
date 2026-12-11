// const Expense = require("../models/expenseTable");
// const User = require("../models/userTable");
// const sequelize = require("../util/database");
// const { suggestCategory } = require("../services/geminiService");

// const addExpense = async (req, res) => {
//   let transaction;

//   try {
//     transaction = await sequelize.transaction();

//     const expenseamount = Number(req.body.expenseamount);
//     const description = req.body.description;

//     // Ask Gemini to suggest the category
//     const category = await suggestCategory(description);

//     const expense = await Expense.create(
//       {
//         expenseamount: expenseamount,
//         description: description,
//         category: category,
//         userId: req.user.id,
//       },
//       { transaction },
//     );

//     await User.increment("totalExpenses", {
//       by: expenseamount,
//       where: {
//         id: req.user.id,
//       },
//       transaction,
//     });

//     await transaction.commit();

//     res.status(201).json({ expense, success: true });
//   } catch (err) {
//     if (transaction && !transaction.finished) {
//       await transaction.rollback();
//     }

//     console.log(err);
//     res.status(500).json({ success: false, error: err.message });
//   }
// };

// const getExpenses = async (req, res) => {
//   try {
//     const requestedPage = Number(req.query.page);

//     const page =
//       Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

//     // Available page sizes
//     const allowedPageSizes = [10, 25, 50, 100];

//     const requestedLimit = Number(req.query.limit);

//     const limit = allowedPageSizes.includes(requestedLimit)
//       ? requestedLimit
//       : 10;

//     const where = {
//       userId: req.user.id,
//     };

//     // Count all expenses
//     const count = await Expense.count({ where });

//     const totalPages = Math.max(1, Math.ceil(count / limit));

//     // Handle invalid page numbers
//     const currentPage = Math.min(page, totalPages);

//     const offset = (currentPage - 1) * limit;

//     // Fetch expenses
//     const expenses = await Expense.findAll({
//       where,
//       limit,
//       offset,
//       order: [["id", "DESC"]],
//     });

//     res.status(200).json({
//       expenses,
//       currentPage,
//       totalPages,
//       totalExpenses: count,
//       limit,
//       hasPreviousPage: currentPage > 1,
//       hasNextPage: currentPage < totalPages,
//       success: true,
//     });
//   } catch (err) {
//     console.log(err);

//     res.status(500).json({
//       error: err.message,
//       success: false,
//     });
//   }
// };

// const deleteExpense = async (req, res) => {
//   let transaction;

//   try {
//     transaction = await sequelize.transaction();

//     const id = req.params.id;

//     const expense = await Expense.findOne({
//       where: {
//         id: id,
//         userId: req.user.id,
//       },
//       transaction,
//     });

//     if (!expense) {
//       await transaction.rollback();

//       return res.status(404).json({
//         success: false,
//         message: "Expense not found",
//       });
//     }

//     await expense.destroy({ transaction });

//     await User.decrement("totalExpenses", {
//       by: expense.expenseamount,
//       where: {
//         id: req.user.id,
//       },
//       transaction,
//     });

//     await transaction.commit();

//     res.status(200).json({
//       success: true,
//       message: "Expense deleted successfully",
//     });
//   } catch (err) {
//     if (transaction && !transaction.finished) {
//       await transaction.rollback();
//     }

//     console.log(err);

//     res.status(500).json({
//       success: false,
//       error: err.message,
//     });
//   }
// };

// module.exports = {
//   addExpense,
//   getExpenses,
//   deleteExpense,
// };



const mongoose = require("mongoose");
const Expense = require("../models/expenseTable");
const User = require("../models/userTable");
const { suggestCategory } = require("../services/geminiService");

const addExpense = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const expenseamount = Number(req.body.expenseamount);
    const description = req.body.description;
    const category = await suggestCategory(description);

    let expense;

    await session.withTransaction(async () => {
      const expenses = await Expense.create(
        [{
          expenseamount,
          description,
          category,
          userId: req.user.id
        }],
        { session }
      );

      expense = expenses[0];

      await User.updateOne(
        { _id: req.user.id },
        { $inc: { totalExpenses: expenseamount } },
        { session }
      );
    });

    res.status(201).json({ expense, success: true });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  } finally {
    await session.endSession();
  }
};

const getExpenses = async (req, res) => {
  try {
    const requestedPage = Number(req.query.page);

    const page =
      Number.isInteger(requestedPage) && requestedPage > 0
        ? requestedPage : 1;

    const requestedLimit = Number(req.query.limit);

    const limit = [10, 25, 50, 100].includes(requestedLimit)
      ? requestedLimit : 10;

    const filter = { userId: req.user.id };

    const count = await Expense.countDocuments(filter);

    const totalPages = Math.max(1, Math.ceil(count / limit));

    const currentPage = Math.min(page, totalPages);

    const expenses = await Expense.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((currentPage - 1) * limit)
      .limit(limit);

    res.status(200).json({
      expenses,
      currentPage,
      totalPages,
      totalExpenses: count,
      limit,
      hasPreviousPage: currentPage > 1,
      hasNextPage: currentPage < totalPages,
      success: true
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

const deleteExpense = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    let expense;

    await session.withTransaction(async () => {
      expense = await Expense.findOneAndDelete(
        {
          _id: req.params.id,
          userId: req.user.id
        },
        { session }
      );

      if (!expense) return;

      await User.updateOne(
        { _id: req.user.id },
        { $inc: { totalExpenses: -expense.expenseamount } },
        { session }
      );
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Expense deleted successfully"
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  } finally {
    await session.endSession();
  }
};

module.exports = {
  addExpense,
  getExpenses,
  deleteExpense
};