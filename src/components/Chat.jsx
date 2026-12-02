import { useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { createSocketConnection } from "../utils/socket";
import { useSelector } from "react-redux";
import { BASE_URL } from "../utils/constants";
import axios from "axios";
const Chat = () => {
  const { userId } = useParams();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const user = useSelector((store) => store.user);
  const roomId = user?._id;
  const fetchChatMessages = async () => {
    const chat = await axios.get(BASE_URL + "/chat/" + userId, {
      withCredentials: true,
    });
    console.log(chat.data.messages);
    const chatMessages = chat?.data?.messages.map((msg) => {
      const { sender, text } = msg;
      return {
        firstName: sender?.firstName,
        lastName: sender?.lastName,
        text: text,
        createdAt: msg?.createdAt,
      };
    });
    setMessages(chatMessages);
  };
  useEffect(() => {
    fetchChatMessages();
  }, []);
  useEffect(() => {
    if (!roomId || !userId) return;
    const socket = createSocketConnection();
    socket.emit("joinchat", { firstName: user.firstName, roomId, userId });
    socket.on("receiveMessage", ({ firstName, lastName, text, createdAt }) => {
      setMessages((prev) => [
        ...prev,
        {
          firstName,
          lastName,
          text,
          createdAt: createdAt || new Date().toISOString(),
        },
      ]);
    });
    return () => {
      socket.disconnect();
    };
  }, [roomId, userId]);
  const formatISTTime = (dateValue) => {
    if (!dateValue) return "";
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return "";

    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true, // set to false for 24-hour format
    }).format(date);
  };
  const sendMessage = () => {
    const socket = createSocketConnection();
    socket.emit("sendMessage", {
      firstName: user.firstName,
      lastName: user.lastName,
      roomId,
      userId,
      text: newMessage,
    });
    setNewMessage("");
  };
  return (
    <div className="w-2/3 mx-auto border border-gray-700 m-5 h-[60vh] flex flex-col">
      <h1 className="p-5 border-b border-gray-700">Chat</h1>

      <div className="flex-1 overflow-y-auto p-5">
        {messages.map((msg, index) => (
          <div
            key={index}
            className={
              "chat" +
              (user?.firstName === msg?.firstName
                ? "chat chat-start"
                : "chat chat-end")
            }
           
          >
            <div className="chat-image avatar">
              <div className="w-10 rounded-full"></div>
            </div>
            <div className="chat-header">
              <time className="text-xs opacity-50">
                {formatISTTime(msg.createdAt || msg.timestamp)}
              </time>
            </div>
            <div className="chat-bubble">{msg.text}</div>
            <div className="chat-footer opacity-50">Delivered</div>
          </div>
        ))}
      </div>

      <div className="p-5 border-t border-gray-700 flex items-center gap-2">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 border border-gray-700 text-white rounded px-3 py-2 bg-transparent"
        />
        <button onClick={sendMessage} type="button" className="btn btn-primary">
          Send
        </button>
      </div>
    </div>
  );
};

export default Chat;
