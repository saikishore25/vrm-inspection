const asyncHandler = require("express-async-handler");
const { searchDetections } = require("../services/searchServices");

const searchPage = asyncHandler(async (req, res) => {
    const filters = req.body;
    const data = await searchDetections(filters);
    res.json(data);
});

module.exports = {
    searchPage,
};
