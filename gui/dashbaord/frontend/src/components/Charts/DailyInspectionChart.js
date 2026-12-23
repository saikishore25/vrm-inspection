import React, { useEffect } from 'react';
import * as echarts from 'echarts';

export default function DailyInspectionChart({data}) {

  // const okdata= data.map((item)=>{return JSON.parse(item.ok)});
  // console.log(okdata)
  const okInspectionsData = data.map((item)=>{return JSON.parse(item.ok)});
  const ngInspectionsData = data.map((item)=>{return JSON.parse(item.ng)});
  const fokInspectionsData = data.map((item)=>{return JSON.parse(item.fok)});

  useEffect(() => {
    var chartDom = document.getElementById('main1');
    var myChart = echarts.init(chartDom);

    // Calculate the width required for the longest y-axis label
    const calculateMargin = (data) => {
      const maxLabelLength = Math.max(...data.map(value => value.toString().length));
      const approxCharWidth = 10; // Approximate width of a character in pixels
      return maxLabelLength * approxCharWidth + 65; // Add some padding
    };

    const leftMargin = calculateMargin(okInspectionsData);
    const rightMargin = calculateMargin(ngInspectionsData);

    var option;
    
    const colors = ['#395dab','#707784', '#ffdfa9'];
    option = {
      color: colors,
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross'
        }
      },
      grid: {
        left: `${leftMargin}px`,
        right: `${rightMargin}px`,
        bottom:'115px'
      },
      legend: {
        data: ['OK Inspections', 'NG Inspections', 'FOK Inspections']
      },
      xAxis: [
        {
          type: 'category',
          axisTick: {
            alignWithLabel: true
          },
          axisLabel: {
            interval: 0, // Show all labels
            rotate: 45, // Rotate labels for better visibility if needed
          },
          // prettier-ignore
          data: data.map((item)=>{
            let date = new Date(item.date);
            date.setDate(date.getDate() + 1);
            return date.toISOString().slice(0, 10);
          })
        }
      ],
      yAxis: [
        {
          type: 'value',
          name: 'OK Inspections',
          nameGap: 22,
          position: 'left',
          alignTicks: true,
          axisLine: {
            show: true,
            lineStyle: {
              color: colors[0]
            }
          },
          axisLabel: {
            formatter: '{value}',
          }
        },
        {
          type: 'value',
          name: 'NG Inspections',
          nameGap: 22,
          position: 'right',
          alignTicks: true,
          offset: 0,
          axisLine: {
            show: true,
            lineStyle: {
              color: colors[1]
            }
          },
          axisLabel: {
            formatter: '{value}',
          }
        },
        
      ],
      dataZoom: [
        {
          type: 'slider',
          xAxisIndex: 0,
          start: 0,
          end: 100
        }
      ],
      series: [
        {
          name: 'OK Inspections',
          type: 'bar',
          data: okInspectionsData,
          label: {
            show: true,
            position: 'top', // Position the label on top of the bar
            fontFamily: 'Inter',
            fontSize: 14,
            fontWeight: 'normal',
            fontStyle: 'normal',
            lineHeight: 20, // Line height in pixels
            color: '#707784',
            formatter: function (params) {
              // Format large numbers with commas
              return params.value.toLocaleString();
            }
          }
        },
        {
          name: 'NG Inspections',
          type: 'bar',
          yAxisIndex: 1,
          data: ngInspectionsData,
          label: {
            show: true,
            position: 'top', // Position the label on top of the bar
            fontFamily: 'Inter',
            fontSize: 14,
            fontWeight: 'normal',
            fontStyle: 'normal',
            lineHeight: 20, // Line height in pixels
            color: '#707784',
            formatter: function (params) {
              // Format large numbers with commas
              return params.value.toLocaleString();
            }
          }
        },
        {
          name: 'FOK Inspections',
          type: 'bar',
          yAxisIndex: 1,
          data: fokInspectionsData,
          label: {
            show: true,
            position: 'top', // Position the label on top of the bar
            fontFamily: 'Inter',
            fontSize: 14,
            fontWeight: 'normal',
            fontStyle: 'normal',
            lineHeight: 20, // Line height in pixels
            // color: '#fbdeb6',
            formatter: function (params) {
              // Format large numbers with commas
              return params.value.toLocaleString();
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
  }, [okInspectionsData, ngInspectionsData]);

  return (
    <div id="main1" style={{ width: '100%', height: '376px' }}></div>
  );
}
