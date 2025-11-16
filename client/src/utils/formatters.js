import moment from 'moment';

// Format duration from milliseconds to human readable format
export const formatDuration = (milliseconds) => {
  if (!milliseconds || milliseconds < 0) return '0h 0m';
  
  const hours = Math.floor(milliseconds / (1000 * 60 * 60));
  const minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));
  
  return `${hours}h ${minutes}m`;
};

// Format date for display
export const formatDate = (date, format = 'YYYY-MM-DD') => {
  return moment(date).format(format);
};

// Format datetime for display
export const formatDateTime = (date, format = 'YYYY-MM-DD HH:mm') => {
  return moment(date).format(format);
};

// Format time for display
export const formatTime = (date, format = 'HH:mm') => {
  return moment(date).format(format);
};

// Get relative time (e.g., "2 hours ago")
export const getRelativeTime = (date) => {
  return moment(date).fromNow();
};

// Calculate duration between two dates
export const calculateDuration = (startTime, endTime, pausedDuration = 0) => {
  if (!startTime) return 0;
  
  const end = endTime ? moment(endTime) : moment();
  const start = moment(startTime);
  const totalTime = end.diff(start);
  
  return Math.max(0, totalTime - pausedDuration);
};

// Format status for display
export const formatStatus = (status) => {
  const statusMap = {
    running: 'Running',
    paused: 'Paused',
    stopped: 'Stopped',
    completed: 'Completed'
  };
  
  return statusMap[status] || status;
};

// Get status color class
export const getStatusColor = (status) => {
  const colorMap = {
    running: 'text-green-600 bg-green-100',
    paused: 'text-yellow-600 bg-yellow-100',
    stopped: 'text-gray-600 bg-gray-100',
    completed: 'text-blue-600 bg-blue-100'
  };
  
  return colorMap[status] || 'text-gray-600 bg-gray-100';
};

// Truncate text
export const truncateText = (text, maxLength = 50) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};
