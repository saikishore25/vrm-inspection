const asyncHandler= require('express-async-handler')
const {getConnection}= require('../Config/db');
const {buildAggregatedColumns, buildDefectLabelColumns, buildZeroDetectionObject, buildCameraResponse, helperFunc} = require('../utils/queryBuilder');
const path = require('path');
const fs = require('fs').promises;


const fetchData=async(query)=>{
    const connection = await getConnection();
        
    try {
        
        return new Promise((resolve, reject) => {
        connection.query(query, (error, results, fields) => {
            if (error) {
            reject(error);
            } else {
            resolve(results);
            }
        });
        });
    } catch (error) {
        console.error('Error executing query:', error);
    } finally {
        connection.release(); // Release the connection back to the pool
    }
}


const get_box_elements = asyncHandler(async(req,res)=>{

    const {part_id, camera_name} = req.params;

    const data  = await fetchData(`SELECT * FROM ${camera_name} where part_id='${part_id}';`);

    res.json(data)
})

const add_box_element = asyncHandler(async(req,res)=>{
    const element = req.body;

    const data  = await fetchData(`INSERT INTO ${element.camera_name} (part_id, class, location, tolerance) values ('${element.part_id}', '${element.class}', '${element.location}', '${element.tolerance}');`);

    res.json(data)
})

const delete_box_element = asyncHandler(async (req, res) => {
    const element = req.body;

    const query = `
        DELETE FROM ${element.camera_name}
        WHERE part_id='${element.part_id}'
        AND class='${element.class}'
        AND location='${element.location}'
        AND tolerance='${element.tolerance}'
    `;

    const data = await fetchData(query);
    res.json(data);
});


const get_master_copy = asyncHandler(async (req, res) => {
    const data = await fetchData(`
        SELECT 
            rc.part_name AS part_id,
            rc.defects AS total_defects,

            -- CLASS COUNTS (hole, nut, stud...)
            ${buildAggregatedColumns(2)},

            -- DEFECT LABEL COUNTS (dent, scratch...) ONLY FROM recipe.defects
            ${buildDefectLabelColumns()}

        FROM recipe rc

        LEFT JOIN (
            SELECT part_id, ${buildAggregatedColumns(3)}
            FROM camera_1 GROUP BY part_id

            UNION ALL
            SELECT part_id, ${buildAggregatedColumns(3)}
            FROM camera_2 GROUP BY part_id

            UNION ALL
            SELECT part_id, ${buildAggregatedColumns(3)}
            FROM camera_3 GROUP BY part_id

            UNION ALL
            SELECT part_id, ${buildAggregatedColumns(3)}
            FROM camera_4 GROUP BY part_id

            UNION ALL
            SELECT part_id, ${buildAggregatedColumns(3)}
            FROM camera_5 GROUP BY part_id

            UNION ALL
            SELECT part_id, ${buildAggregatedColumns(3)}
            FROM camera_6 GROUP BY part_id

            UNION ALL
            SELECT part_id, ${buildAggregatedColumns(3)}
            FROM camera_7 GROUP BY part_id

            UNION ALL
            SELECT part_id, ${buildAggregatedColumns(3)}
            FROM camera_8 GROUP BY part_id

            UNION ALL
            SELECT part_id, ${buildAggregatedColumns(3)}
            FROM camera_9 GROUP BY part_id
        ) AS cr 
        ON rc.part_name = cr.part_id

        GROUP BY rc.part_name;
    `);

    res.json(data);
});




const getMasterCopyDetails = asyncHandler(async (req, res) => {
    
    const connection = await getConnection();
    try {
        const variant_id = req.params.variant_id;
        console.log("Variant ID: ", variant_id);
        if (variant_id == undefined) {
            res.json("Undefined Value");
        } 
        else {

            const count1 = `SELECT COUNT(*) as count FROM camera_1 where part_id=?`;
            const count2 = `SELECT COUNT(*) as count FROM camera_2 where part_id=?`;
            const count3 = `SELECT COUNT(*) as count FROM camera_3 where part_id=?`;
            const count4 = `SELECT COUNT(*) as count FROM camera_4 where part_id=?`;
            const count5 = `SELECT COUNT(*) as count FROM camera_5 where part_id=?`;
            const count6 = `SELECT COUNT(*) as count FROM camera_6 where part_id=?`;
            const count7 = `SELECT COUNT(*) as count FROM camera_7 where part_id=?`;
            const count8 = `SELECT COUNT(*) as count FROM camera_8 where part_id=?`;
            const count9 = `SELECT COUNT(*) as count FROM camera_9 where part_id=?`;
            
            const values = [variant_id];
            const count_data1 = await connection.promise().query(count1, values);
            const count_data2 = await connection.promise().query(count2, values);
            const count_data3 = await connection.promise().query(count3, values);
            const count_data4 = await connection.promise().query(count4, values);
            const count_data5 = await connection.promise().query(count5, values);
            const count_data6 = await connection.promise().query(count6, values);
            const count_data7 = await connection.promise().query(count7, values);
            const count_data8 = await connection.promise().query(count8, values);
            const count_data9 = await connection.promise().query(count9, values);
            if (
                count_data1[0][0].count +
                count_data2[0][0].count +
                count_data3[0][0].count +
                count_data4[0][0].count +
                count_data5[0][0].count +
                count_data6[0][0].count +
                count_data7[0][0].count +
                count_data8[0][0].count +
                count_data9[0][0].count ==
                0
            ) {
                console.log("No records available");
                res.json({
                    [variant_id]: {
                        camera_1: buildZeroDetectionObject(),
                        camera_2: buildZeroDetectionObject(),
                        camera_3: buildZeroDetectionObject(),
                        camera_4: buildZeroDetectionObject(),
                        camera_5: buildZeroDetectionObject(),
                        camera_6: buildZeroDetectionObject(),
                        camera_7: buildZeroDetectionObject(),
                        camera_8: buildZeroDetectionObject(),
                        camera_9: buildZeroDetectionObject()
                    },
                });
            } 

            else {
                const query1 = `SELECT ${buildAggregatedColumns(4)} FROM camera_1 where part_id=? group by part_id`;
                const query2 = `SELECT ${buildAggregatedColumns(4)} FROM camera_2 where part_id=? group by part_id`;
                const query3 = `SELECT ${buildAggregatedColumns(4)} FROM camera_3 where part_id=? group by part_id`;
                const query4 = `SELECT ${buildAggregatedColumns(4)} FROM camera_4 where part_id=? group by part_id`;
                const query5 = `SELECT ${buildAggregatedColumns(4)} FROM camera_5 where part_id=? group by part_id`;
                const query6 = `SELECT ${buildAggregatedColumns(4)} FROM camera_6 where part_id=? group by part_id`;
                const query7 = `SELECT ${buildAggregatedColumns(4)} FROM camera_7 where part_id=? group by part_id`;
                const query8 = `SELECT ${buildAggregatedColumns(4)} FROM camera_8 where part_id=? group by part_id`;
                const query9 = `SELECT ${buildAggregatedColumns(4)} FROM camera_9 where part_id=? group by part_id`;
                const data1 = await connection.promise().query(query1, values);
                const data2 = await connection.promise().query(query2, values);
                const data3 = await connection.promise().query(query3, values);
                const data4 = await connection.promise().query(query4, values);
                const data5 = await connection.promise().query(query5, values);
                const data6 = await connection.promise().query(query6, values);
                const data7 = await connection.promise().query(query7, values);
                const data8 = await connection.promise().query(query8, values);
                const data9 = await connection.promise().query(query9, values);
                const query11 = `SELECT class,location, tolerance FROM camera_1 where part_id=?`;
                const query22 = `SELECT class,location, tolerance FROM camera_2 where part_id=?`;
                const query33 = `SELECT class,location, tolerance FROM camera_3 where part_id=?`;
                const query44 = `SELECT class,location, tolerance FROM camera_4 where part_id=?`;
                const query55 = `SELECT class,location, tolerance FROM camera_5 where part_id=?`;
                const query66 = `SELECT class,location, tolerance FROM camera_6 where part_id=?`;
                const query77 = `SELECT class,location, tolerance FROM camera_7 where part_id=?`;
                const query88 = `SELECT class,location, tolerance FROM camera_8 where part_id=?`;
                const query99 = `SELECT class,location, tolerance FROM camera_9 where part_id=?`;
                const data11 = await connection.promise().query(query11, values);
                const data22 = await connection.promise().query(query22, values);
                const data33 = await connection.promise().query(query33, values);
                const data44 = await connection.promise().query(query44, values);
                const data55 = await connection.promise().query(query55, values);
                const data66 = await connection.promise().query(query66, values);
                const data77 = await connection.promise().query(query77, values);
                const data88 = await connection.promise().query(query88, values);
                const data99 = await connection.promise().query(query99, values);

                const defectQuery = `SELECT defects FROM recipe WHERE part_name=?`;
                const defectData = await connection.promise().query(defectQuery, [variant_id]);

                const defects = defectData[0][0]?.defects ?? [];

                res.json({
                    [variant_id]: {
                        defects,
                        camera_1: buildCameraResponse(data1[0][0], helperFunc(data11[0])),
                        camera_2: buildCameraResponse(data2[0][0], helperFunc(data22[0])),
                        camera_3: buildCameraResponse(data3[0][0], helperFunc(data33[0])),
                        camera_4: buildCameraResponse(data4[0][0], helperFunc(data44[0])),
                        camera_5: buildCameraResponse(data5[0][0], helperFunc(data55[0])),
                        camera_6: buildCameraResponse(data6[0][0], helperFunc(data66[0])),
                        camera_7: buildCameraResponse(data7[0][0], helperFunc(data77[0])),
                        camera_8: buildCameraResponse(data8[0][0], helperFunc(data88[0])),
                        camera_9: buildCameraResponse(data9[0][0], helperFunc(data99[0]))
                    },
                });
            }
        }
    } 
    catch (err) {
        console.log(err);
        res.json("Something went wrong" + err);
    } 
    finally {
        connection.release();
    }
});


module.exports= {

    get_box_elements,
    add_box_element,
    delete_box_element,
    get_master_copy,
    getMasterCopyDetails

}