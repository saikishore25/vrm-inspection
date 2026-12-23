import {pdf_file_headers,csv_file_headers} from './initialData.js';
import jsPDF from "jspdf";
import autoTable from 'jspdf-autotable';
import classLabels from '../../src/utils/class_labels.json';

export function getFormattedDateTime() {
  const now = new Date();

  const pad = (n) => n.toString().padStart(2, '0');

  const day = pad(now.getDate());
  const month = pad(now.getMonth() + 1); // Months are 0-based
  const year = now.getFullYear();

  const hours = pad(now.getHours());
  const minutes = pad(now.getMinutes());
  const seconds = pad(now.getSeconds());

  return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
}

export function updateCardsData(cardsData,totalInspectionRes) {
  // console.log(cardsData,totalInspectionRes);
  
  const updatedCards = cardsData.map(card => ({
    ...card,
    value: totalInspectionRes[card.key] !== null && totalInspectionRes[card.key] !== undefined
      ? totalInspectionRes[card.key]
      : 0
  }));

  return updatedCards;
}

export function minMaxDate() {
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset()); 
    const minDate = new Date(today);
    minDate.setDate(today.getDate() - 44);
    const maxDate = today.toISOString().slice(0, 10);

  return { minDate, maxDate };
}

export const handlePdfDownload = (user,pdfSummaryData,data, fromDate,toDate) => {
  // console.log("res",user,pdfSummaryData,data);
  
    const doc = new jsPDF();

    doc.setFontSize(15);
    doc.setTextColor("#000000");
    doc.setFillColor("#040b2e");
    doc.text("VGUARD BATTERY INSPECTION SYSTEM", 105, 20, { align: 'center' });

    doc.setDrawColor(0);
    doc.setLineWidth(0.2);
    doc.line(10, 30, 200, 30);
    doc.text("Inspection Results", 36, 38, { align: 'center' });

    // Add date, time
    doc.setFontSize(14);
    doc.setTextColor("#000000");
    doc.setFillColor("#182047");
    autoTable(doc,{
      body: [
        ['Created On: ' + new Date().toDateString(), `Created By: ${user}`, 'From: ' + fromDate, 'To: ' + toDate],
      ],
      startY: 43,
    });

    autoTable(doc,{
      head: [['Title Case', 'Total Count']],
      theme: 'grid',
      startY: 55,
      headStyles: { fillColor: [51, 122, 183] },
      columnStyles: {
        0: { cellWidth: 'wrap' },
        1: { cellWidth: 'wrap' },
      },
      bodyStyles: { align: 'center' },
      body: [
        ['Total Bumper Inspections', pdfSummaryData?.total_inspections],
        ['OK Inspections', pdfSummaryData?.ok_inspections || 0],
        ['NG Inspections', pdfSummaryData?.ng_inspections || 0],
        ['Defects', pdfSummaryData?.defects || 0]
      ],
    });
    autoTable(doc,{
      startY: 100,
      head: [pdf_file_headers],
      body: data.map((item, index) => [item.inspection_id, item?.customer_name, item?.model_type, item?.model_number, item?.date, item?.shift, item?.inspection_result]),
      rowPageBreak: 'avoid',
      styles: {
        fontSize: 10,
        cellPadding: 2,
        overflow: 'linebreak'
      },
      columnStyles: {
        0: { cellWidth: 45 },
        1: { cellWidth: 25 },
        2: { cellWidth: 20 },
        3: { cellWidth: 20 },
        4: { cellWidth: 38 },
        5: { cellWidth: 15 },
        6: { cellWidth: 18 },
      },
    });

    doc.save(`${fromDate} - ${toDate}.pdf`);
};

export const handleCsvDownload = (data, fileName) => {
    const dataArray = data.map((item, index) => [`="${item.inspection_id}"`, item?.customer_name, item?.model_type, item?.model_number, `="${item?.date}"`, item?.shift, item?.inspection_result, item?.defects, item?.defects_details?.marking,item?.defects_details?.pattern, item?.defects_details?.separator]);
    const columnHeadings = csv_file_headers;
    const csvContent = "data:text/csv;charset=utf-8," + [columnHeadings, ...dataArray].map(row => row.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);

    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${fileName}.csv`);
    link.style.display = "none";

    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);
};

export function buildDefaultDetection() {
  const obj = {
    ok: 0,
    ng: 0,
  };

  classLabels.forEach(item => {
    obj[item.key] = 0; 
  });

  return obj;
}


export function base64ToBlob(base64) {
  const binary = atob(base64); 
  const len = binary.length;
  const bytes = new Uint8Array(len);

  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return new Blob([bytes], { type: "image/jpeg" });
}
