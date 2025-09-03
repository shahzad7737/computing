import React, { useEffect, useState } from "react";
import { absenteesAPI } from "../services/api";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import "jspdf-autotable";

interface CallLog {
  _id: string;
  student: { name: string; rollNo: string; cellNo: string };
  class: { name: string };
  date: string;
  remark: string;
}

const CallLog: React.FC = () => {
  const [date, setDate] = useState<string>(new Date().toISOString().split("T")[0]); // default today
  const [logs, setLogs] = useState<CallLog[]>([]);

  useEffect(() => {
    fetchLogs();
  }, [date]);

  const fetchLogs = async () => {
    try {
      const data = await absenteesAPI.getCallLog(date);
      setLogs(data);
    } catch (err) {
      console.error("Error fetching logs", err);
    }
  };
  const handleExportPDF = () => {
  if (!logs || logs.length === 0) {
    alert("No data available to export");
    return;
  }

  const doc = new jsPDF();
  const formattedDate = new Date(logs[0].date).toLocaleDateString("en-GB", {
  weekday: "long",   // 👈 this adds the day name
  day: "2-digit",
  month: "long",
  year: "numeric",
});
  // Title
  doc.setFontSize(14);
  doc.text("Call Log Report", 14, 22);
  doc.text(formattedDate,100,22);

  // Table
  const tableColumn = ["Name", "Roll No", "Class", "Remark"];
  const tableRows: any[] = [];

  logs.forEach((item: any) => {
    const rowData = [
      item.student?.name || "N/A",
      item.student?.rollNo || "N/A",
      item.class?.name || "N/A",
      item.remark,
    ];
    tableRows.push(rowData);
  });

  autoTable(doc, {
    head: [tableColumn],
    body: tableRows,
    startY: 30,
  });

  // Export PDF
  const pdfBlob = doc.output("blob");
  saveAs(pdfBlob, `CallLog_${new Date().toISOString().slice(0, 10)}.pdf`);
};
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Call Log</h1>

      <div className="flex items-center gap-4 mb-6">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="border px-3 py-2 rounded"
        />
        <button
          onClick={handleExportPDF}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          Export to PDF
        </button>
      </div>

      <table className="min-w-full border">
        <thead>
          <tr className="bg-gray-100">
            <th className="border px-4 py-2">#</th>
            <th className="border px-4 py-2">Student</th>
            <th className="border px-4 py-2">Roll No</th>
            <th className="border px-4 py-2">Cell No</th>
            <th className="border px-4 py-2">Class</th>
            <th className="border px-4 py-2">Remark</th>
            <th className="border px-4 py-2">Date</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log, index) => (
            <tr key={log._id}>
              <td className="border px-4 py-2">{index + 1}</td>
              <td className="border px-4 py-2">{log.student?.name}</td>
              <td className="border px-4 py-2">{log.student?.rollNo}</td>
              <td className="border px-4 py-2">{log.student?.cellNo}</td>
              <td className="border px-4 py-2">{log.class?.name}</td>
              <td className="border px-4 py-2">{log.remark}</td>
              <td className="border px-4 py-2">{new Date(log.date).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default CallLog;
