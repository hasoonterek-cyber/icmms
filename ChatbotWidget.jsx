import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Paper,
  IconButton,
  TextField,
  Typography,
  Avatar,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Fab,
  Badge,
  Divider,
  CircularProgress
} from '@mui/material';
import {
  Send as SendIcon,
  Close as CloseIcon,
  Chat as ChatIcon,
  Person as PersonIcon,
  SmartToy as BotIcon
} from '@mui/icons-material';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

const ChatbotWidget = ({ unitId }) => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [quickReplies, setQuickReplies] = useState([]);
  const messagesEndRef = useRef(null);
  const { user } = useAuth();

  // پیام خوش‌آمدگویی اولیه
  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([
        {
          id: 1,
          text: 'سلام! من ربات واحد شما هستم. چگونه می‌توانم کمک کنم؟',
          sender: 'bot',
          timestamp: new Date(),
          quickReplies: [
            { text: '📝 ثبت گزارش روزانه', payload: 'daily_report' },
            { text: '🚨 گزارش مشکل', payload: 'create_ticket' },
            { text: '🔧 PMهای امروز', payload: 'today_pm' },
            { text: '📊 موجودی', payload: 'stock' }
          ]
        }
      ]);
    }
  }, [open]);

  // اسکرول به آخرین پیام
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = {
      id: Date.now(),
      text: input,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await api.post('/chatbot/process', {
        message: input,
        unit_id: unitId
      });

      const botMessage = {
        id: Date.now() + 1,
        text: response.data.message,
        sender: 'bot',
        timestamp: new Date(),
        quickReplies: response.data.quick_replies || []
      };

      setMessages(prev => [...prev, botMessage]);
      setQuickReplies(response.data.quick_replies || []);
    } catch (error) {
      console.error('Chatbot error:', error);
      const errorMessage = {
        id: Date.now() + 1,
        text: 'متاسفانه در پردازش پیام مشکلی پیش آمد. لطفا مجددا تلاش کنید.',
        sender: 'bot',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickReply = async (payload) => {
    const quickReplyMessage = {
      id: Date.now(),
      text: payload,
      sender: 'user',
      timestamp: new Date(),
      isQuickReply: true
    };

    setMessages(prev => [...prev, quickReplyMessage]);
    setLoading(true);

    try {
      const response = await api.post('/chatbot/process', {
        message: payload,
        unit_id: unitId
      });

      const botMessage = {
        id: Date.now() + 1,
        text: response.data.message,
        sender: 'bot',
        timestamp: new Date(),
        quickReplies: response.data.quick_replies || []
      };

      setMessages(prev => [...prev, botMessage]);
      setQuickReplies(response.data.quick_replies || []);
    } catch (error) {
      console.error('Quick reply error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('fa-IR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <>
      {/* دکمه شناور چت‌بات */}
      <Fab
        color="primary"
        aria-label="chat"
        onClick={() => setOpen(true)}
        sx={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 1000
        }}
      >
        <Badge badgeContent={1} color="error">
          <ChatIcon />
        </Badge>
      </Fab>

      {/* پنجره چت */}
      {open && (
        <Paper
          elevation={24}
          sx={{
            position: 'fixed',
            bottom: 90,
            right: 24,
            width: 350,
            height: 500,
            display: 'flex',
            flexDirection: 'column',
            zIndex: 1000,
            borderRadius: 2
          }}
        >
          {/* هدر */}
          <Box
            sx={{
              p: 2,
              bgcolor: 'primary.main',
              color: 'white',
              borderTopLeftRadius: 8,
              borderTopRightRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <BotIcon />
              <Typography variant="h6">
                ربات واحد
              </Typography>
            </Box>
            <IconButton
              size="small"
              onClick={() => setOpen(false)}
              sx={{ color: 'white' }}
            >
              <CloseIcon />
            </IconButton>
          </Box>

          {/* بدنه چت */}
          <Box
            sx={{
              flex: 1,
              overflow: 'auto',
              p: 2,
              bgcolor: 'grey.50'
            }}
          >
            <List sx={{ pb: 0 }}>
              {messages.map((msg) => (
                <React.Fragment key={msg.id}>
                  <ListItem
                    sx={{
                      flexDirection: msg.sender === 'user' ? 'row-reverse' : 'row',
                      alignItems: 'flex-start',
                      py: 1
                    }}
                  >
                    <ListItemAvatar
                      sx={{
                        minWidth: 40,
                        alignSelf: 'flex-start'
                      }}
                    >
                      <Avatar
                        sx={{
                          bgcolor: msg.sender === 'user' ? 'secondary.main' : 'primary.main',
                          width: 32,
                          height: 32
                        }}
                      >
                        {msg.sender === 'user' ? (
                          <PersonIcon fontSize="small" />
                        ) : (
                          <BotIcon fontSize="small" />
                        )}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      sx={{
                        ml: msg.sender === 'user' ? 0 : 1,
                        mr: msg.sender === 'user' ? 1 : 0,
                        textAlign: msg.sender === 'user' ? 'right' : 'left'
                      }}
                      primary={
                        <Paper
                          elevation={0}
                          sx={{
                            p: 1.5,
                            bgcolor: msg.sender === 'user' ? 'secondary.light' : 'grey.100',
                            borderRadius: 2,
                            display: 'inline-block',
                            maxWidth: '80%',
                            wordBreak: 'break-word'
                          }}
                        >
                          <Typography variant="body2">
                            {msg.text}
                          </Typography>
                        </Paper>
                      }
                      secondary={
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{
                            display: 'block',
                            mt: 0.5,
                            textAlign: msg.sender === 'user' ? 'right' : 'left'
                          }}
                        >
                          {formatTime(msg.timestamp)}
                        </Typography>
                      }
                    />
                  </ListItem>

                  {/* Quick Replies */}
                  {msg.quickReplies && msg.quickReplies.length > 0 && (
                    <Box sx={{ mt: 1, mb: 2, px: 1 }}>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'flex-start' }}>
                        {msg.quickReplies.map((reply, index) => (
                          <Paper
                            key={index}
                            elevation={0}
                            onClick={() => handleQuickReply(reply.payload || reply.text)}
                            sx={{
                              p: 1,
                              bgcolor: 'primary.light',
                              color: 'primary.contrastText',
                              borderRadius: 2,
                              cursor: 'pointer',
                              '&:hover': {
                                bgcolor: 'primary.main'
                              }
                            }}
                          >
                            <Typography variant="caption">
                              {reply.text}
                            </Typography>
                          </Paper>
                        ))}
                      </Box>
                    </Box>
                  )}
                </React.Fragment>
              ))}
              {loading && (
                <ListItem>
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
                      <BotIcon fontSize="small" />
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CircularProgress size={16} />
                        <Typography variant="body2">در حال پردازش...</Typography>
                      </Box>
                    }
                  />
                </ListItem>
              )}
              <div ref={messagesEndRef} />
            </List>
          </Box>

          {/* فیلد ورودی */}
          <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="پیام خود را وارد کنید..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                multiline
                maxRows={3}
                disabled={loading}
              />
              <IconButton
                color="primary"
                onClick={handleSend}
                disabled={!input.trim() || loading}
              >
                <SendIcon />
              </IconButton>
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              از ربات برای گزارش روزانه، ثبت تیکت و سوالات فنی استفاده کنید
            </Typography>
          </Box>
        </Paper>
      )}
    </>
  );
};

export default ChatbotWidget;