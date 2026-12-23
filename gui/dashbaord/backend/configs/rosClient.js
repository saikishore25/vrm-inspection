const ROSLIB = require("roslib");
const { currentRecipe } = require("./socketConfig");
const { putInspectionRecord } = require("../services/inspectionServices");

let io;

const initializeROS = (socketIO) => {

    io = socketIO;

    const ros = new ROSLIB.Ros({
        url: "ws://localhost:9090"
    });

    ros.on("connection", () => {
        console.log("ROS Connected");
    });

    ros.on("error", (err) => {
        console.error(err);
    });

    ros.on("close", () => {
        console.log("ROS Closed");
    });

    const inspectionTopic = new ROSLIB.Topic({
        ros,
        name: "/inspection_result",
        messageType: "std_msgs/String"
    });

    inspectionTopic.subscribe(async (msg) => {

        try {

            const inspectionResult = JSON.parse(msg.data);

            const finalData = {
                ...inspectionResult,
                variant_id: currentRecipe.variant_id,
                user: currentRecipe.user
            };

            console.log("Inspection Result:", finalData);

            await putInspectionRecord(finalData);

            io.emit(
                "inspection_result",
                finalData
            );

        } catch (err) {

            console.error(err);
        }
    });
};

module.exports = {
    initializeROS
};