import React, { useEffect } from 'react';
import * as echarts from 'echarts';

export default function DefectsChart({ ok, ng, fok}) {
  const yAxisData = [ok, ng, fok];
  const xAxisData = ['OK', 'NG', 'FOK'];

  const colorPalette = ['#395dab', '#d3d6da', '#ffdfa9'];

  useEffect(() => {
    var chartDom = document.getElementById('main');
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
          center: ['55%', '45%'],
          data: data,
          label: {
            show: true, // Show labels on the segments
            position: 'inside', // Position labels inside the segments
            formatter: '{d}%', // Display percentage
            color: '#f4f5f6', // Label color
            fontSize: 14,
            fontFamily: 'Inter'
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)'
            }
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
    <div id="main" style={{ marginTop: '-15px', width: '100%', height: '336px' }}></div>
  );
}
