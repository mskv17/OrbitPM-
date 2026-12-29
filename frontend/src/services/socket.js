import { io } from "socket.io-client";

let socket = null;
let currentUserId = null;
let currentBoardId = null;
let currentCardId = null;

const SOCKET_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:1800";

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      withCredentials: true,
      autoConnect: true,
      transports: ["websocket", "polling"],
    });

    // Rejoin rooms on reconnect
    socket.on("connect", () => {
      if (currentUserId) {
        socket.emit("join:user", currentUserId);
      }
      if (currentBoardId) {
        socket.emit("join:board", currentBoardId);
      }
      if (currentCardId) {
        socket.emit("join:card", currentCardId);
      }
    });
  }
  return socket;
}

export function joinBoard(boardId) {
  currentBoardId = boardId;
  const s = getSocket();
  if (s && boardId) {
    s.emit("join:board", boardId);
  }
}

export function leaveBoard(boardId) {
  if (currentBoardId === boardId) {
    currentBoardId = null;
  }
  const s = getSocket();
  if (s && boardId) {
    s.emit("leave:board", boardId);
  }
}

export function joinUser(userId) {
  currentUserId = userId;
  const s = getSocket();
  if (s && userId) {
    s.emit("join:user", userId);
  }
}

export function leaveUser(userId) {
  if (currentUserId === userId) {
    currentUserId = null;
  }
  const s = getSocket();
  if (s && userId) {
    s.emit("leave:user", userId);
  }
}

export function joinCard(cardId) {
  currentCardId = cardId;
  const s = getSocket();
  if (s && cardId) {
    s.emit("join:card", cardId);
  }
}

export function leaveCard(cardId) {
  if (currentCardId === cardId) {
    currentCardId = null;
  }
  const s = getSocket();
  if (s && cardId) {
    s.emit("leave:card", cardId);
  }
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export default getSocket;
