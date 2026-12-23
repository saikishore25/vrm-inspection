const asyncHandler = require("express-async-handler");
const {
    findRecipeByPartName,
    getAllRecipes,
    updateRecipe,
    saveFault,
    deleteARecipe,
    createRecipe,
    getFaults
} = require("../services/hmiServices");

const postRecipe = asyncHandler(async (req, res) => {
    const data = req.body;

    const existing = await findRecipeByPartName(data.part_name);
    // console.log("Exisiting", existing)
    if (existing) {
        return res.status(409).json({
            message: "Part name already exists"
        });
    }


    await createRecipe(data);
    res.json("Recipe created successfully");
});

const getPartsList = asyncHandler(async (req, res) => {
    const rows = await getAllRecipes();

    const parsed = rows.map(item => ({
        ...item,
        defects:
            typeof item.defects === "string"
                ? JSON.parse(item.defects || "[]")
                : item.defects
    }));

    res.json(parsed);
});

const editRecipe = asyncHandler(async (req, res) => {
    const { id } = req.body;

    if (!id) {
        return res.status(400).json({ message: "Recipe id is required" });
    }

    try {
        const result = await updateRecipe(req.body);

        if (!result) {
            return res.status(400).json({ message: "No valid fields to update" });
        }

        res.json({ message: "Recipe edited successfully" });
    } 
    
    catch (err) {
        if (err.message === "Part name already exists") {
            return res.status(409).json({ message: err.message });
        }
        throw err;
    }
});


const deleteRecipe = asyncHandler(async (req, res) => {
    const item = req.body;
    // console.log("Deleting recipe with id:", item);

    if (!item.id) {
        return res.status(400).json("Recipe id is required");
    }
    const result = await deleteARecipe(item.id);

    if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Recipe not found" });
    }

    res.json({
        success: true,
        deleted: result.affectedRows
    });
});

const saveFaultLogger = asyncHandler(async (req, res) => {
    const { name, description, occured_time, reset_time } = req.body;
    // console.log("Saving fault:", name, description, occured_time, reset_time);

    const result = await saveFault(name, description, occured_time, reset_time);
    res.json({ insertedId: result.insertId });
});


const getFaultLogger = asyncHandler(async (req, res) => {
    const rows = await getFaults();
    res.json(rows);
}
);
module.exports = {
    postRecipe,
    getPartsList,
    editRecipe,
    deleteRecipe,
    saveFaultLogger,
    getFaultLogger
};
