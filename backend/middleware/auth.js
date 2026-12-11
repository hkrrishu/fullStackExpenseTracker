const jwt = require("jsonwebtoken");
const User = require("../models/userTable");

// OLD SEQUELIZE AUTHENTICATION

/*
const authenticate = (req, res, next) => {
    try {
        const token = req.header('Authorization');

        const user = jwt.verify(token, process.env.JWT_SECRET);

        User.findByPk(user.userId).then(user => {
            req.user = user;
            next();
        });

    } catch (err) {
        return res.status(401).json({ success: false });
    }
};
*/

// NEW MONGOOSE AUTHENTICATION

const authenticate = async (req, res, next) => {
    try {
        const token = req.header("Authorization");

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findById(decoded.userId);

        if (!user) {
            return res.status(401).json({ success: false });
        }

        req.user = user;
        next();

    } catch (err) {
        return res.status(401).json({ success: false });
    }
};

module.exports = {
    authenticate
};