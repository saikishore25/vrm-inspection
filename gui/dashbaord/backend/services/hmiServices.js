const { pool } = require("../configs/dbConfig");

const findRecipeById = async (id) => {
    const [rows] = await pool.query(
        "SELECT * FROM recipe WHERE id = ?",
        [id]
    );
    return rows[0] || null;
};

const findRecipeByPartName = async (part_name) => {
    const [rows] = await pool.query(
        "SELECT * FROM recipe WHERE part_name = ?",
        [part_name]
    );
    return rows[0] || null;
};

const isPartNameTaken = async (part_name, id) => {
    const [rows] = await pool.query(
        "SELECT id FROM recipe WHERE part_name = ? AND id != ?",
        [part_name, id]
    );
    return rows.length > 0;
};

const createRecipe = async (data) => {
    const query = `
        INSERT INTO recipe
        (part_name, guide_distance, arm_position, pitch_distance, defects)
        VALUES (?, ?, ?, ?, ?)
    `;

    const params = [
        data.part_name,
        data.guide_distance,
        data.arm_position,
        data.pitch_distance,
        JSON.stringify(data.defects || [])
    ];

    const [result] = await pool.query(query, params);
    return result;
};

const getAllRecipes = async () => {
    const [rows] = await pool.query(`
        SELECT
            id,
            part_name,
            guide_distance,
            arm_position,
            pitch_distance,
            defects
        FROM recipe
        ORDER BY created_at DESC
    `);
    return rows;
};

const updateRecipe = async (data) => {
    if (!data.id) {
        throw new Error("Recipe id is required");
    }

    const existing = await findRecipeById(data.id);
    if (!existing) {
        throw new Error("Recipe not found");
    }

    if (data.part_name !== undefined) {
        const taken = await isPartNameTaken(data.part_name, data.id);
        if (taken) {
            throw new Error("Part name already exists");
        }
    }

    const updates = [];
    const params = [];

    if (data.part_name !== undefined) {
        updates.push("part_name = ?");
        params.push(data.part_name);
    }
    if (data.guide_distance !== undefined) {
        updates.push("guide_distance = ?");
        params.push(data.guide_distance);
    }
    if (data.arm_position !== undefined) {
        updates.push("arm_position = ?");
        params.push(data.arm_position);
    }
    if (data.pitch_distance !== undefined) {
        updates.push("pitch_distance = ?");
        params.push(data.pitch_distance);
    }
    if (data.defects !== undefined) {
        updates.push("defects = ?");
        params.push(JSON.stringify(data.defects));
    }

    if (!updates.length) {
        return null;
    }

    params.push(data.id);

    const query = `
        UPDATE recipe
        SET ${updates.join(", ")}
        WHERE id = ?
    `;

    const [result] = await pool.query(query, params);
    return result;
};

const deleteARecipe = async (id) => {
    const [result] = await pool.query(
        "DELETE FROM recipe WHERE id = ?",
        [id]
    );
    // console.log("Reuslt", result)
    return result;
};

const saveFault = async (name, description, occured_time, reset_time) => {
    const [result] = await pool.query(
        "INSERT INTO fault_records (fault_name, description, occured_time, reset_time) VALUES (?, ?, ?, ?)",
        [name, JSON.stringify(description), occured_time, reset_time]
    );
    return result;
};

const getFaults = async () => {
    const [rows] = await pool.query(
        "SELECT fault_id, fault_name, description, occured_time, reset_time FROM fault_records ORDER BY occured_time DESC"
    );
    return rows;
}

module.exports = {
    findRecipeById,
    findRecipeByPartName,
    createRecipe,
    getAllRecipes,
    updateRecipe,
    deleteARecipe,
    saveFault,
    getFaults
};
