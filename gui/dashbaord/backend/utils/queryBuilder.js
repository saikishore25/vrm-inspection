const { default: build } = require('next/dist/build');
const classLabels = require('../../frontend/src/utils/class_labels.json');
const defectLabels = require("../../frontend/src/utils/defect_labels.json");
const extraLabels = require("../../frontend/src/utils/extra_labels.json")

const totalLabels = [...classLabels, ...extraLabels]
const buildAggregatedColumns = (id) => {
    if (id == 1) {
        return classLabels
            .map(item => `SUM(CASE WHEN result = 0 THEN ${item.key} ELSE 0 END) AS ${item.key}`)
            .join(",\n              ");
    }
    else if (id == 2) {
        return classLabels
            .map(item => `COALESCE(SUM(cr.${item.key}),0) AS ${item.key}`)
            .join(",\n              ");
    }
    else if (id == 3) {
        return classLabels
            .map(item => `SUM(CASE WHEN class = '${item.value}' THEN 1 ELSE 0 END) AS ${item.key}`)
            .join(",\n              ");
    }
    else if (id == 4) {
        return totalLabels
            .map(item => `SUM(CASE WHEN class = '${item.value}' THEN 1 ELSE 0 END) AS ${item.key}`)
            .join(",\n              ");
    }

    return classLabels
        .map(item => `SUM(${item.key}) AS ${item.key}`)
        .join(",\n              ");
};

const buildDefectLabelColumns = () => {
    return defectLabels
        .map(item => `COALESCE(JSON_EXTRACT(rc.defects, '$.${item.key}'), 0) AS ${item.key}`)
        .join(",\n              ");
};

const buildTotalAggregatedColumns = (id) => {
    if (id == 1) {
        return classLabels
            .map(item => `SUM(total_${item.key}) AS total_${item.key}`)
            .join(",\n              ");
    }
    return classLabels
        .map(item => `SUM(total_${item.key}) AS total_${item.key}`)
        .join(",\n              ");
};

function buildZeroDetectionObject() {
    const obj = {};
    totalLabels.forEach(label => {
        obj[label.value] = {count: 0, bounding_boxes: []};  
    });
    return obj;
}

function buildCameraResponse(data, locations) {
    console.log("Data", data, locations);

    const obj = {};

    classLabels.forEach(label => {
        const count = parseInt(data?.[label.key], 10) || 0;

        obj[label.value] = {
        count,
        bounding_boxes: locations?.[label.value] || []
        };
    });

    extraLabels.forEach(label => {
        const count = parseInt(data?.[label.key], 10) || 0;
        const boxes = locations?.[label.value] || [];

        if (count === 0 && boxes.length === 0) return;

        obj[label.value] = {
        count,
        bounding_boxes: boxes
        };
    });

    return obj;
}


function buildDefectAggregatedColumns() {
    return defectLabels
        .map(item => `SUM(${item.key}) AS ${item.key}`)
        .join(",\n              ");
}

const helperFunc = (allRows) => {
    const grouped = {};

    allRows.forEach(row => {
        const cls = row.class;

        if (!grouped[cls]) {
        grouped[cls] = [];
        }

        grouped[cls].push({
        location: row.location,
        tolerance: row.tolerance
        });
    });

    return grouped;
};
module.exports = {
  buildAggregatedColumns,
  buildTotalAggregatedColumns,
  buildZeroDetectionObject,
  buildCameraResponse,
  buildDefectAggregatedColumns,
  buildDefectLabelColumns,
  helperFunc
};