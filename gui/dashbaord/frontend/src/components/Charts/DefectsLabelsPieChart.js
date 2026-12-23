import { useEffect } from "react";
import * as echarts from "echarts";
import defectLabels from "../../utils/defect_labels.json";

export default function DefectLabelsPieChart({ defects }) {
  // Y-axis values mapped from the props
  const yAxisData = defectLabels.map(label =>
    parseInt(defects?.[label.key], 10) || 0
  );

  // console.log("DefectLabelsPieChart defects:", defects);

  // X-axis display labels
  const xAxisData = defectLabels.map(label => label.value);

  const colorPalette = [
    "#FDCB89", "#BE6F00", "#395DAB", "#515966", "#4976D6",
    "#FFAB00", "#707784", "#294683"
  ];

  useEffect(() => {
    const chartDom = document.getElementById("defectLabelsPieChart");
    if (!chartDom) return;

    const myChart = echarts.init(chartDom);

    // Construct pie chart data
    const chartData = xAxisData.map((label, index) => ({
      value: yAxisData[index],
      name: label,
      itemStyle: { color: colorPalette[index % colorPalette.length] }
    }));

    const option = {
      tooltip: {
        trigger: "item",
        formatter: "{b}<br/>Count: {c} <br/>({d}%)",
      },
      legend: {
        orient: "vertical",
        left: "left",
      },
      series: [
        {
          name: "Defects",
          type: "pie",
          radius: ["40%", "70%"],
          center: ["55%", "40%"],
          data: chartData,
          label: {
            show: true,
            position: "inside",
            formatter: params => {
              if (params.value === 0) return ""; // hide zero slices
              return `${params.percent}%`;
            },
            color: "#fff",
            fontSize: 14,
          },
          labelLine: { show: false },
          emphasis: {
            scale: true,
            scaleSize: 8,
            itemStyle: {
              shadowBlur: 10,
              shadowColor: "rgba(0,0,0,0.4)",
            },
          },
        },
      ],
    };

    myChart.setOption(option);

    return () => myChart.dispose();
  }, [defects]);

  return (
    <div
      id="defectLabelsPieChart"
      style={{
        width: "100%",
        height: "336px",
        marginTop: "10px",
        display: "flex",
        justifyContent: "center",
      }}
    />
  );
}
