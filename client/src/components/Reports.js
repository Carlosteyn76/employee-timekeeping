import React, { useState, useEffect } from 'react';
import { reportsAPI } from '../utils/api';
import { formatDuration, formatDate, formatDateTime } from '../utils/formatters';
import { Calendar, Download, FileText, Clock, BarChart3 } from 'lucide-react';
import LoadingSpinner from './common/LoadingSpinner';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const Reports = () => {
  const [reportType, setReportType] = useState('daily');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [weekStart, setWeekStart] = useState(getWeekStart(new Date()).toISOString().split('T')[0]);
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function getWeekStart(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
    return new Date(d.setDate(diff));
  }

  useEffect(() => {
    fetchReport();
  }, [reportType, selectedDate, weekStart]);

  const fetchReport = async () => {
    try {
      setLoading(true);
      setError('');
      
      let response;
      switch (reportType) {
        case 'daily':
          response = await reportsAPI.getDailySummary(selectedDate);
          break;
        case 'weekly':
          response = await reportsAPI.getWeeklyTimesheet(weekStart);
          break;
        case 'custom':
          if (customStartDate && customEndDate) {
            response = await reportsAPI.getRangeReport({
              startDate: customStartDate,
              endDate: customEndDate,
            });
          } else {
            setReportData(null);
            return;
          }
          break;
        default:
          return;
      }
      
      setReportData(response.data);
    } catch (err) {
      console.error('Report fetch error:', err);
      setError(err.response?.data?.message || 'Failed to load report');
      setReportData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleCustomDateSubmit = () => {
    if (customStartDate && customEndDate) {
      fetchReport();
    }
  };

  const generatePDF = () => {
    if (!reportData) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    
    // Header
    doc.setFontSize(20);
    doc.text('Time Tracking Report', pageWidth / 2, 20, { align: 'center' });
    
    doc.setFontSize(12);
    let yPos = 35;
    
    // Report details
    if (reportType === 'daily') {
      doc.text(`Daily Report - ${formatDate(reportData.date, 'MMMM DD, YYYY')}`, 20, yPos);
      yPos += 10;
      doc.text(`Total Time: ${reportData.totalDurationFormatted}`, 20, yPos);
      yPos += 10;
      doc.text(`Total Entries: ${reportData.totalEntries}`, 20, yPos);
      yPos += 20;
      
      // Activities table
      if (reportData.activities.length > 0) {
        doc.text('Activities Summary:', 20, yPos);
        yPos += 10;
        
        const activityData = reportData.activities.map(activity => [
          activity.name,
          activity.durationFormatted,
          activity.entries.toString(),
          activity.completed.toString(),
        ]);
        
        doc.autoTable({
          startY: yPos,
          head: [['Activity', 'Duration', 'Entries', 'Completed']],
          body: activityData,
          margin: { left: 20, right: 20 },
        });
        
        yPos = doc.lastAutoTable.finalY + 20;
      }
      
      // Detailed entries
      if (reportData.entries.length > 0) {
        doc.text('Detailed Entries:', 20, yPos);
        yPos += 10;
        
        const entryData = reportData.entries.map(entry => [
          entry.activity.name,
          formatDateTime(entry.startTime, 'HH:mm'),
          entry.endTime ? formatDateTime(entry.endTime, 'HH:mm') : 'Ongoing',
          entry.totalDuration ? formatDuration(entry.totalDuration) : '-',
          entry.status,
          entry.notes || '-',
        ]);
        
        doc.autoTable({
          startY: yPos,
          head: [['Activity', 'Start', 'End', 'Duration', 'Status', 'Notes']],
          body: entryData,
          margin: { left: 20, right: 20 },
          columnStyles: {
            5: { cellWidth: 40 } // Notes column
          },
        });
      }
    } else if (reportType === 'weekly') {
      doc.text(`Weekly Report - ${formatDate(reportData.weekStart, 'MMMM DD')} to ${formatDate(reportData.weekEnd, 'MMMM DD, YYYY')}`, 20, yPos);
      yPos += 10;
      doc.text(`Total Time: ${reportData.totalWeekDurationFormatted}`, 20, yPos);
      yPos += 10;
      doc.text(`Total Entries: ${reportData.totalEntries}`, 20, yPos);
      yPos += 20;
      
      // Daily breakdown
      doc.text('Daily Breakdown:', 20, yPos);
      yPos += 10;
      
      const dailyData = reportData.days.map(day => [
        `${day.dayName} (${formatDate(day.date, 'MM/DD')})`,
        day.totalDurationFormatted,
        day.entries.length.toString(),
        day.activitiesFormatted.map(a => `${a.name}: ${a.durationFormatted}`).join(', ') || '-',
      ]);
      
      doc.autoTable({
        startY: yPos,
        head: [['Day', 'Total Duration', 'Entries', 'Activities']],
        body: dailyData,
        margin: { left: 20, right: 20 },
        columnStyles: {
          3: { cellWidth: 60 } // Activities column
        },
      });
    } else if (reportType === 'custom') {
      doc.text(`Custom Report - ${formatDate(reportData.startDate, 'MMMM DD')} to ${formatDate(reportData.endDate, 'MMMM DD, YYYY')}`, 20, yPos);
      yPos += 10;
      doc.text(`Total Time: ${reportData.totalDurationFormatted}`, 20, yPos);
      yPos += 10;
      doc.text(`Total Entries: ${reportData.totalEntries}`, 20, yPos);
      yPos += 20;
      
      // Activities summary
      if (reportData.activities.length > 0) {
        doc.text('Activities Summary:', 20, yPos);
        yPos += 10;
        
        const activityData = reportData.activities.map(activity => [
          activity.name,
          activity.durationFormatted,
          activity.entries.toString(),
          activity.completed.toString(),
        ]);
        
        doc.autoTable({
          startY: yPos,
          head: [['Activity', 'Duration', 'Entries', 'Completed']],
          body: activityData,
          margin: { left: 20, right: 20 },
        });
      }
    }
    
    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(10);
      doc.text(`Generated on ${formatDateTime(new Date())}`, 20, doc.internal.pageSize.height - 10);
      doc.text(`Page ${i} of ${pageCount}`, pageWidth - 30, doc.internal.pageSize.height - 10);
    }
    
    // Save the PDF
    const fileName = `timesheet_${reportType}_${formatDate(new Date(), 'YYYY-MM-DD')}.pdf`;
    doc.save(fileName);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="mt-1 text-sm text-gray-600">
          View and export your time tracking reports
        </p>
      </div>

      {/* Report Type Selection */}
      <div className="card">
        <div className="flex items-center space-x-4 mb-4">
          <div className="flex space-x-2">
            <button
              onClick={() => setReportType('daily')}
              className={`px-3 py-2 text-sm font-medium rounded-md ${
                reportType === 'daily'
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Calendar className="h-4 w-4 inline mr-1" />
              Daily
            </button>
            <button
              onClick={() => setReportType('weekly')}
              className={`px-3 py-2 text-sm font-medium rounded-md ${
                reportType === 'weekly'
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <BarChart3 className="h-4 w-4 inline mr-1" />
              Weekly
            </button>
            <button
              onClick={() => setReportType('custom')}
              className={`px-3 py-2 text-sm font-medium rounded-md ${
                reportType === 'custom'
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <FileText className="h-4 w-4 inline mr-1" />
              Custom Range
            </button>
          </div>
          
          {reportData && (
            <button
              onClick={generatePDF}
              className="btn btn-primary ml-auto"
            >
              <Download className="h-4 w-4 mr-2" />
              Export PDF
            </button>
          )}
        </div>

        {/* Date Selection */}
        <div className="flex items-center space-x-4">
          {reportType === 'daily' && (
            <div>
              <label htmlFor="date" className="block text-sm font-medium text-gray-700">
                Date
              </label>
              <input
                type="date"
                id="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="input mt-1"
              />
            </div>
          )}

          {reportType === 'weekly' && (
            <div>
              <label htmlFor="weekStart" className="block text-sm font-medium text-gray-700">
                Week Starting
              </label>
              <input
                type="date"
                id="weekStart"
                value={weekStart}
                onChange={(e) => setWeekStart(e.target.value)}
                className="input mt-1"
              />
            </div>
          )}

          {reportType === 'custom' && (
            <div className="flex items-end space-x-4">
              <div>
                <label htmlFor="startDate" className="block text-sm font-medium text-gray-700">
                  Start Date
                </label>
                <input
                  type="date"
                  id="startDate"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="input mt-1"
                />
              </div>
              <div>
                <label htmlFor="endDate" className="block text-sm font-medium text-gray-700">
                  End Date
                </label>
                <input
                  type="date"
                  id="endDate"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="input mt-1"
                />
              </div>
              <button
                onClick={handleCustomDateSubmit}
                disabled={!customStartDate || !customEndDate}
                className="btn btn-primary"
              >
                Generate Report
              </button>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-md bg-red-50 p-4">
          <div className="text-sm text-red-700">{error}</div>
        </div>
      )}

      {loading && <LoadingSpinner text="Loading report..." />}

      {/* Report Content */}
      {reportData && !loading && (
        <div className="space-y-6">
          {/* Summary */}
          <div className="card">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Summary</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex items-center">
                <Clock className="h-8 w-8 text-primary-600 mr-3" />
                <div>
                  <p className="text-sm text-gray-500">Total Time</p>
                  <p className="text-lg font-medium text-gray-900">
                    {reportData.totalDurationFormatted || reportData.totalWeekDurationFormatted}
                  </p>
                </div>
              </div>
              <div className="flex items-center">
                <FileText className="h-8 w-8 text-green-600 mr-3" />
                <div>
                  <p className="text-sm text-gray-500">Total Entries</p>
                  <p className="text-lg font-medium text-gray-900">
                    {reportData.totalEntries}
                  </p>
                </div>
              </div>
              <div className="flex items-center">
                <BarChart3 className="h-8 w-8 text-blue-600 mr-3" />
                <div>
                  <p className="text-sm text-gray-500">Activities</p>
                  <p className="text-lg font-medium text-gray-900">
                    {reportData.activities?.length || reportData.days?.length || 0}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Daily Report */}
          {reportType === 'daily' && reportData.activities && (
            <div className="card">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Activities Breakdown</h2>
              <div className="space-y-3">
                {reportData.activities.map((activity, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{activity.name}</p>
                      <p className="text-xs text-gray-500">
                        {activity.entries} {activity.entries === 1 ? 'entry' : 'entries'}
                        {activity.completed > 0 && ` • ${activity.completed} completed`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">
                        {activity.durationFormatted}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Weekly Report */}
          {reportType === 'weekly' && reportData.days && (
            <div className="card">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Daily Breakdown</h2>
              <div className="space-y-3">
                {reportData.days.map((day, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-medium text-gray-900">
                        {day.dayName} ({formatDate(day.date, 'MM/DD')})
                      </h3>
                      <span className="text-sm font-medium text-gray-900">
                        {day.totalDurationFormatted}
                      </span>
                    </div>
                    {day.activitiesFormatted.length > 0 && (
                      <div className="space-y-1">
                        {day.activitiesFormatted.map((activity, actIndex) => (
                          <div key={actIndex} className="flex justify-between text-xs text-gray-600">
                            <span>{activity.name}</span>
                            <span>{activity.durationFormatted}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Custom Range Report */}
          {reportType === 'custom' && reportData.activities && (
            <div className="card">
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                Activities Summary ({formatDate(reportData.startDate)} - {formatDate(reportData.endDate)})
              </h2>
              <div className="space-y-3">
                {reportData.activities.map((activity, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{activity.name}</p>
                      <p className="text-xs text-gray-500">
                        {activity.entries} {activity.entries === 1 ? 'entry' : 'entries'}
                        {activity.completed > 0 && ` • ${activity.completed} completed`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">
                        {activity.durationFormatted}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Reports;
