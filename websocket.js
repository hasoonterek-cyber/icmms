// websocket.js
class WebSocketService {
  constructor() {
    this.socket = null;
    this.callbacks = {};
  }

  connect(userId, userRole) {
    const wsUrl = `ws://localhost:8000/ws/${userId}/${userRole}`;
    this.socket = new WebSocket(wsUrl);

    this.socket.onopen = () => {
      console.log('WebSocket connected');
      this.startHeartbeat();
    };

    this.socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      this.handleMessage(data);
    };

    this.socket.onclose = () => {
      console.log('WebSocket disconnected');
      setTimeout(() => this.connect(userId, userRole), 3000);
    };
  }

  startHeartbeat() {
    setInterval(() => {
      if (this.socket.readyState === WebSocket.OPEN) {
        this.socket.send(JSON.stringify({ type: 'ping' }));
      }
    }, 30000);
  }

  handleMessage(data) {
    const { type } = data;
    
    if (type === 'user_created') {
      // به‌روزرسانی لیست کاربران
      this.trigger('users_updated', data);
    } else if (type === 'equipment_created') {
      // به‌روزرسانی لیست تجهیزات
      this.trigger('equipments_updated', data);
    } else if (type === 'report_created') {
      // به‌روزرسانی لیست گزارش‌ها
      this.trigger('reports_updated', data);
    } else if (type === 'chat_message') {
      // دریافت پیام چت
      this.trigger('chat_message', data);
    }
  }

  on(event, callback) {
    this.callbacks[event] = callback;
  }

  trigger(event, data) {
    if (this.callbacks[event]) {
      this.callbacks[event](data);
    }
  }

  sendChatMessage(roomId, message, userId) {
    const data = {
      type: 'chat_message',
      room_id: roomId,
      message: message,
      user_id: userId
    };
    this.socket.send(JSON.stringify(data));
  }
}

export const wsService = new WebSocketService();