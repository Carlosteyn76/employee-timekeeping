import { io } from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
  }

  connect(user) {
    if (this.socket) {
      this.disconnect();
    }

    this.socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
    });

    this.socket.on('connect', () => {
      console.log('Connected to server');
      this.isConnected = true;
      
      // Join user-specific room
      this.socket.emit('join-user-room', user.id);
      
      // Join admin room if user is admin
      if (user.role === 'admin') {
        this.socket.emit('join-admin-room');
      }
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from server');
      this.isConnected = false;
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  // Time entry event listeners
  onTimeEntryStarted(callback) {
    if (this.socket) {
      this.socket.on('timeEntryStarted', callback);
    }
  }

  onTimeEntryPaused(callback) {
    if (this.socket) {
      this.socket.on('timeEntryPaused', callback);
    }
  }

  onTimeEntryResumed(callback) {
    if (this.socket) {
      this.socket.on('timeEntryResumed', callback);
    }
  }

  onTimeEntryStopped(callback) {
    if (this.socket) {
      this.socket.on('timeEntryStopped', callback);
    }
  }

  onTimeEntryCompleted(callback) {
    if (this.socket) {
      this.socket.on('timeEntryCompleted', callback);
    }
  }

  onTimeEntryAutoPaused(callback) {
    if (this.socket) {
      this.socket.on('timeEntryAutoPaused', callback);
    }
  }

  // Remove event listeners
  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }

  // Check connection status
  isSocketConnected() {
    return this.isConnected && this.socket?.connected;
  }
}

// Create singleton instance
const socketService = new SocketService();

export default socketService;
