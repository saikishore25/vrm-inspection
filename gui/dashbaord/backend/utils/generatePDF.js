const { jsPDF } = require("jspdf");
const autoTable = require("jspdf-autotable").default;
const fs = require("fs");
const path = require("path");

const generatePDF = async (data, from, to, shift, user = {}) => {
  const doc = new jsPDF();

  // -------- LOGO --------
  try {
    const logoPath = path.join(process.cwd(), "src/assets/images/vrm_logo.jpg");

    if (fs.existsSync(logoPath)) {
      const logoBase64 = fs.readFileSync(logoPath).toString("base64");
      doc.addImage(`data:image/jpeg;base64,${logoBase64}`, "JPEG", 10, 12, 20, 10);
    }
  } catch (err) {
    console.log("Logo load failed:", err.message);
  }

  // -------- HEADER --------
  doc.setFontSize(15);
  doc.setTextColor("#000000");
  doc.text("VRM METAZINE PARTS INSPECTION", 110, 20, { align: "center" });

  doc.setDrawColor(0);
  doc.setLineWidth(0.2);
  doc.line(10, 30, 200, 30);

  doc.text("Inspection Result Summary", 105, 38, { align: "center" });

  // -------- META INFO --------
  const now = new Date().toLocaleString();

  autoTable(doc, {
    body: [[
      `Created On: ${now}`,
      `Created By: ${user?.firstname || "System"}`,
      `From: ${from}`,
      `To: ${to}`,
      `Shift: ${shift == 1 ? "A" : shift == 2 ? "B" : "A & B"}`
    ]],
    startY: 43,
    styles: { fontSize: 9 }
  });

  // -------- COUNTS --------
  let ok = 0, ng = 0, fok = 0;

  data.forEach(item => {
    if (item.result === 1) ok++;
    else if (item.result === 0) ng++;
    else fok++;
  });

  autoTable(doc, {
    head: [["Title Case", "Total Count"]],
    startY: 55,
    theme: "grid",
    headStyles: { fillColor: [51, 122, 183] },
    bodyStyles: { halign: "center" },
    styles: { fontSize: 10 },
    body: [
      ["Total Parts Inspected", ok + ng + fok],
      ["OK Inspections", ok],
      ["NG Inspections", ng],
      ["FOK Inspections", fok],
    ],
  });

  // -------- MAIN TABLE --------
  const getDate = (dt) => new Date(dt).toLocaleDateString();
  const getTime = (dt) => new Date(dt).toLocaleTimeString();

  autoTable(doc, {
    startY: 95,
    head: [[
      "INSPECTION ID",
      "PART ID",
      "DATE",
      "TIME",
      "SHIFT",
      "STATUS"
    ]],
    body: data.map(row => [
      row.inspection_id,
      row.variant_id,
      getDate(row.datetime),
      getTime(row.datetime),
      row.shift == 1 ? "A" : row.shift == 2 ? "B" : "C",
      row.result == 1 ? "OK" : row.result == 0 ? "NG" : "FOK"
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [41, 128, 185], textColor: 255 },
    didParseCell: (cell) => {
      if (cell.column.index === 5) {
        if (cell.cell.raw === "OK") {
          cell.cell.styles.textColor = [0, 128, 0];
        } else if (cell.cell.raw === "NG") {
          cell.cell.styles.textColor = [255, 0, 0];
        }
      }
    },
  });

  // -------- PAGE NUMBERS --------
  const pageCount = doc.getNumberOfPages();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(9);
    doc.text(`Page ${i} of ${pageCount}`, 105, 290, { align: "center" });
  }

  // ✅ RETURN BUFFER (for API / Email)
  return Buffer.from(doc.output("arraybuffer"));
};

module.exports = generatePDF;