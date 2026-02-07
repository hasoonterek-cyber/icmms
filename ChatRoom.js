import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import './ChatRoom.css'; // استایل جداگانه

const ChatRoom = () => {
  const { user } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [newRoomName, setNewRoomName] = useState('');
  const [roomMembers, setRoomMembers] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const wsRef = useRef(null);

  useEffect(() => {
    if (user) {
      loadChatRooms();
      loadAllUsers();
      connectWebSocket();
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const connectWebSocket = () => {
    if (!user) return;

    const wsUrl = `ws://localhost:8000/ws/${user.id}/${user.role}`;
    wsRef.current = new WebSocket(wsUrl);

    wsRef.current.onopen = () => {
      console.log('✅ WebSocket برای چت متصل شد');
    };

    wsRef.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'chat_message' && data.room_id === currentRoom?.id) {
          setMessages(prev => [...prev, {
            id: Date.now(),
            message: data.message,
            sender_id: data.sender_id,
            timestamp: data.timestamp,
            sender_name: data.sender_name || 'کاربر'
          }]);
        }
      } catch (error) {
        console.error('خطا در پردازش پیام WebSocket:', error);
      }
    };

    wsRef.current.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  };

  const loadChatRooms = async () => {
    try {
      const response = await fetch(`http://localhost:8000/api/chat/rooms/${user.id}`);
      const data = await response.json();
      setRooms(data);
      
      if (data.length > 0 && !currentRoom) {
        setCurrentRoom(data[0]);
        loadRoomMessages(data[0].id);
      }
    } catch (error) {
      console.error('خطا در بارگذاری اتاق‌های چت:', error);
    }
  };

  const loadAllUsers = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/users');
      const data = await response.json();
      setAllUsers(data.filter(u => u.id !== user.id)); // حذف خود کاربر
    } catch (error) {
      console.error('خطا در بارگذاری کاربران:', error);
    }
  };

  const loadRoomMessages = async (roomId) => {
    try {
      const response = await fetch(`http://localhost:8000/api/chat/rooms/${roomId}/messages?limit=50`);
      const data = await response.json();
      setMessages(data);
    } catch (error) {
      console.error('خطا در بارگذاری پیام‌ها:', error);
    }
  };

  const createChatRoom = async () => {
    if (!newRoomName.trim() || selectedUsers.length === 0) {
      alert('لطفا نام اتاق و حداقل یک عضو انتخاب کنید');
      return;
    }

    try {
      const roomData = {
        room_name: newRoomName,
        room_type: 'group',
        department: user.unit_name || 'عمومی',
        member_ids: selectedUsers
      };

      const response = await fetch(`http://localhost:8000/api/chat/rooms?current_user_id=${user.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(roomData)
      });

      if (response.ok) {
        alert('✅ اتاق چت ایجاد شد');
        setNewRoomName('');
        setSelectedUsers([]);
        loadChatRooms();
      }
    } catch (error) {
      console.error('خطا در ایجاد اتاق چت:', error);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !currentRoom) return;

    try {
      const messageData = {
        room_id: currentRoom.id,
        message: newMessage,
        message_type: 'text',
        user_id: user.id
      };

      const response = await fetch('http://localhost:8000/api/chat/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(messageData)
      });

      if (response.ok) {
        // ارسال از طریق WebSocket
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({
            type: 'chat_message',
            room_id: currentRoom.id,
            message: newMessage,
            user_id: user.id,
            timestamp: new Date().toISOString()
          }));
        }
        
        setNewMessage('');
      }
    } catch (error) {
      console.error('خطا در ارسال پیام:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleUserSelect = (userId) => {
    if (selectedUsers.includes(userId)) {
      setSelectedUsers(selectedUsers.filter(id => id !== userId));
    } else {
      setSelectedUsers([...selectedUsers, userId]);
    }
  };

  return (
    <div className="chat-container">
      {/* سایدبار اتاق‌ها */}
      <div className="chat-sidebar">
        <div className="sidebar-header">
          <h3>💬 اتاق‌های چت</h3>
          <button 
            onClick={() => document.getElementById('createRoomModal').style.display = 'block'}
            className="btn-create-room"
          >
            + ایجاد اتاق جدید
          </button>
        </div>

        <div className="rooms-list">
          {rooms.length === 0 ? (
            <div className="empty-state">
              <p>هیچ اتاق چتی وجود ندارد</p>
            </div>
          ) : (
            rooms.map(room => (
              <div 
                key={room.id}
                className={`room-item ${currentRoom?.id === room.id ? 'active' : ''}`}
                onClick={() => {
                  setCurrentRoom(room);
                  loadRoomMessages(room.id);
                }}
              >
                <div className="room-info">
                  <h4>{room.room_name}</h4>
                  <span className="room-meta">
                    👥 {room.member_count} عضو | 💬 {room.message_count} پیام
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* بخش اصلی چت */}
      <div className="chat-main">
        {currentRoom ? (
          <>
            <div className="chat-header">
              <h3>{currentRoom.room_name}</h3>
              <div className="room-details">
                <span>اتاق گروهی</span>
                <span>تاریخ ایجاد: {new Date(currentRoom.created_at).toLocaleDateString('fa-IR')}</span>
              </div>
            </div>

            <div className="messages-container">
              {messages.length === 0 ? (
                <div className="empty-chat">
                  <p>هنوز هیچ پیامی در این اتاق ارسال نشده است</p>
                  <p>اولین پیام را شما ارسال کنید!</p>
                </div>
              ) : (
                messages.map(msg => (
                  <div 
                    key={msg.id} 
                    className={`message ${msg.user_id === user.id ? 'own-message' : 'other-message'}`}
                  >
                    <div className="message-header">
                      <strong>{msg.sender_name || 'کاربر'}</strong>
                      <span className="message-time">
                        {new Date(msg.created_at).toLocaleTimeString('fa-IR', { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </span>
                    </div>
                    <div className="message-content">{msg.message}</div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="message-input-container">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                placeholder="پیام خود را بنویسید..."
                className="message-input"
              />
              <button 
                onClick={sendMessage}
                className="send-button"
                disabled={!newMessage.trim()}
              >
                ارسال
              </button>
            </div>
          </>
        ) : (
          <div className="no-room-selected">
            <h3>👈 یک اتاق چت را از سمت راست انتخاب کنید</h3>
            <p>یا اتاق جدیدی ایجاد کنید</p>
          </div>
        )}
      </div>

      {/* Modal ایجاد اتاق جدید */}
      <div id="createRoomModal" className="modal">
        <div className="modal-content">
          <div className="modal-header">
            <h3>ایجاد اتاق چت جدید</h3>
            <span 
              className="close"
              onClick={() => document.getElementById('createRoomModal').style.display = 'none'}
            >
              &times;
            </span>
          </div>
          
          <div className="modal-body">
            <div className="form-group">
              <label>نام اتاق:</label>
              <input
                type="text"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="مثال: تیم مکانیک واحد ذوب"
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label>انتخاب اعضا:</label>
              <div className="users-selector">
                {allUsers.map(u => (
                  <div 
                    key={u.id}
                    className={`user-select-item ${selectedUsers.includes(u.id) ? 'selected' : ''}`}
                    onClick={() => handleUserSelect(u.id)}
                  >
                    <span>{u.full_name}</span>
                    <span className="user-role">{u.role === 'technician' ? 'تکنسین' : u.role}</span>
                  </div>
                ))}
              </div>
              <p className="selected-count">
                {selectedUsers.length} کاربر انتخاب شده‌اند
              </p>
            </div>
          </div>

          <div className="modal-footer">
            <button 
              onClick={() => document.getElementById('createRoomModal').style.display = 'none'}
              className="btn-cancel"
            >
              انصراف
            </button>
            <button 
              onClick={createChatRoom}
              className="btn-create"
              disabled={!newRoomName.trim() || selectedUsers.length === 0}
            >
              ایجاد اتاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatRoom;