import React, { useEffect } from 'react';
import * as echarts from 'echarts';

export default function DefectsChart_1({ defects = {} }) {
  const {
    hole = 0,
    nut = 0,
    weld_spot = 0,
    stud = 0,
    nut_backside = 0,
    stud_backside = 0,
    c_shape = 0
  } = defects;

  const yAxisData = [
    Number(hole),
    Number(nut),
    Number(weld_spot),
    Number(stud),
    Number(nut_backside),
    Number(stud_backside),
    Number(c_shape)
  ];
  const xAxisData = ['Holes', 'Nuts', 'Weld Spots', 'Studs', 'Nuts Backside', 'Studs Backside', 'C Shapes'];

  const colorPalette = [
    '#FDCB89', '#BE6F00', '#3b4453', '#395DAB', '#DA8B00', '#515966',
    '#4976D6', '#FFAB00', '#707784', '#294683'
  ];

  useEffect(() => {
    var chartDom = document.getElementById('main2');
    var myChart = echarts.init(chartDom);

    var data = xAxisData.map((name, index) => ({
      value: yAxisData[index],
      name: name,
      itemStyle: {
        color: colorPalette[index]
      }
    }));

    var option = {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)' // Tooltip with name, value, and percentage
      },
      legend: {
        orient: 'vertical',
        left: 'left'
      },
      series: [
        {
          name: 'Defects',
          type: 'pie',
          radius: ['40%', '70%'], // Doughnut chart effect
          center: ['55%', '40%'],
          data: data,
          label: {
            show: true, // Show labels on the segments
            position: 'inside', // Position labels inside the segments
            formatter: '{d}%', // Display only the percentage
            color: '#fff', // Label color
            fontSize: 14,
            fontFamily: 'Inter',
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)'
            }
          },
          labelLine: {
            show: false // Disable label lines
          }
        }
      ]
    };

    option && myChart.setOption(option);

    // Cleanup on component unmount
    return () => {
      myChart.dispose();
    };
  }, [yAxisData]);

  return (
    <div id="main2" style={{ marginTop: '5px', width: '100%', height: '336px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}></div>
  );
}
